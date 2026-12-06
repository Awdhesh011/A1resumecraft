const express = require("express");
const path = require("path");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const multer = require("multer");
const { PDFDocument } = require("pdf-lib");

const app = express();
const PORT = process.env.PORT || 3000;
const publicDir = path.join(__dirname, "public");
const MAX_MERGE_FILES = 5;
const MAX_MERGE_FILE_SIZE = 10 * 1024 * 1024;

class PdfMergeError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

const mergeUpload = multer({
  storage: multer.diskStorage({
    destination: (req, _file, callback) => callback(null, req.mergeTempDir),
    filename: (_req, _file, callback) => callback(null, `${crypto.randomUUID()}.pdf`)
  }),
  limits: {
    fileSize: MAX_MERGE_FILE_SIZE,
    files: MAX_MERGE_FILES,
    fields: 0,
    parts: MAX_MERGE_FILES
  },
  fileFilter: (_req, file, callback) => {
    const hasPdfExtension = path.extname(file.originalname).toLowerCase() === ".pdf";
    const allowedMimeTypes = ["application/pdf", "application/x-pdf", "application/octet-stream"];
    if (!hasPdfExtension || !allowedMimeTypes.includes(file.mimetype)) {
      callback(new PdfMergeError("Select PDF files with a .pdf extension."));
      return;
    }
    callback(null, true);
  }
}).array("pdfs", MAX_MERGE_FILES);

function receiveMergeUploads(req, res) {
  return new Promise((resolve, reject) => {
    mergeUpload(req, res, error => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function safeUploadName(filename) {
  return filename.split(/[\\/]/).pop().replace(/[\r\n]/g, "").slice(0, 120) || "Uploaded PDF";
}

function getMergeFailure(error) {
  if (error instanceof PdfMergeError) {
    return { statusCode: error.statusCode, message: error.message };
  }
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return { statusCode: 413, message: "Each PDF must be 10 MB or smaller." };
    }
    if (error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_PART_COUNT") {
      return { statusCode: 400, message: "Select no more than 5 PDF files." };
    }
    return { statusCode: 400, message: "The uploaded files could not be accepted." };
  }
  console.error("PDF merge request failed:", error);
  return { statusCode: 500, message: "The PDFs could not be merged. Please try again." };
}

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.get("/vendor/pdf-lib.min.js", (_req, res, next) => {
  res.sendFile(path.join(__dirname, "node_modules", "pdf-lib", "dist", "pdf-lib.min.js"), error => {
    if (error) next(error);
  });
});
app.get("/vendor/html2canvas.min.js", (_req, res, next) => {
  res.sendFile(path.join(__dirname, "node_modules", "html2canvas", "dist", "html2canvas.min.js"), error => {
    if (error) next(error);
  });
});
app.use(express.static(publicDir));

app.post("/api/pdf/merge", async (req, res) => {
  let tempDir;
  let mergedBytes;
  let failure;
  let cleanupFailed = false;

  try {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "a1resumecraft-merge-"));
    req.mergeTempDir = tempDir;
    await receiveMergeUploads(req, res);

    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length < 2) {
      throw new PdfMergeError("Select at least two PDF files to merge.");
    }

    const mergedPdf = await PDFDocument.create();
    for (const file of files) {
      const name = safeUploadName(file.originalname);
      const fileBytes = await fs.readFile(file.path);
      let sourcePdf;
      try {
        sourcePdf = await PDFDocument.load(fileBytes);
      } catch (error) {
        const message = /encrypt/i.test(error.message)
          ? `${name} is password-protected and cannot be merged.`
          : `${name} is not a valid, readable PDF.`;
        throw new PdfMergeError(message);
      }

      if (sourcePdf.getPageCount() === 0) {
        throw new PdfMergeError(`${name} does not contain any pages.`);
      }

      let pages;
      try {
        pages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices());
      } catch {
        throw new PdfMergeError(`${name} could not be merged. Check that the PDF is not damaged or protected.`);
      }
      pages.forEach(page => mergedPdf.addPage(page));
    }

    mergedBytes = Buffer.from(await mergedPdf.save());
  } catch (error) {
    failure = getMergeFailure(error);
  } finally {
    delete req.mergeTempDir;
    if (tempDir) {
      try {
        await fs.rm(tempDir, { recursive: true, force: true });
      } catch (error) {
        console.error("Failed to remove temporary PDF uploads:", error);
        cleanupFailed = true;
      }
    }
  }

  if (cleanupFailed) {
    return res.status(500).json({ error: "Temporary uploads could not be removed. Please try again." });
  }
  if (failure) {
    return res.status(failure.statusCode).json({ error: failure.message });
  }
  if (!mergedBytes) {
    console.error("PDF merge completed without producing an output buffer.");
    return res.status(500).json({ error: "The merged PDF could not be generated. Please try again." });
  }

  return res.type("application/pdf").attachment("merged.pdf").send(mergedBytes);
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", app: "ResumeCraft", version: "1.0.0" });
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.listen(PORT, () => {
  console.log(`ResumeCraft is running at http://localhost:${PORT}`);
});