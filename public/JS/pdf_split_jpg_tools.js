(() => {
  "use strict";

  const $ = selector => document.querySelector(selector);
  const PDF_LIB_URL = "/vendor/pdf-lib.min.js";
  let pdfLibPromise;

  function loadPdfLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    if (!pdfLibPromise) {
      pdfLibPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = PDF_LIB_URL;
        script.onload = () => window.PDFLib
          ? resolve(window.PDFLib)
          : reject(new Error("The PDF processing library did not initialize."));
        script.onerror = () => {
          script.remove();
          pdfLibPromise = null;
          reject(new Error("The PDF processing library could not be loaded. Check your connection and try again."));
        };
        document.head.append(script);
      });
    }
    return pdfLibPromise;
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function safeFileName(value) {
    return String(value || "document").replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9-_ ]/g, "").trim().replace(/\s+/g, "-") || "document";
  }

  function setStatus(element, message, state = "info") {
    element.textContent = message;
    element.dataset.state = state;
    element.hidden = !message;
  }

  function clearStatus(element) {
    element.textContent = "";
    element.hidden = true;
    delete element.dataset.state;
  }

  function getErrorMessage(error, fallback) {
    if (error && /encrypt|password/i.test(error.message || "")) {
      return "This file is password-protected. Unlock it before processing.";
    }
    return error instanceof Error ? error.message : fallback;
  }

  function registerDropzone(dropzone, onFiles) {
    let dragDepth = 0;
    dropzone.addEventListener("dragenter", event => {
      event.preventDefault();
      dragDepth += 1;
      dropzone.classList.add("is-dragging");
    });
    dropzone.addEventListener("dragover", event => event.preventDefault());
    dropzone.addEventListener("dragleave", event => {
      event.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (!dragDepth) dropzone.classList.remove("is-dragging");
    });
    dropzone.addEventListener("drop", event => {
      event.preventDefault();
      dragDepth = 0;
      dropzone.classList.remove("is-dragging");
      onFiles(event.dataTransfer ? event.dataTransfer.files : []);
    });
  }

  const splitInput = $("#splitPdfInput");
  if (splitInput) {
    const splitDropzone = $("#splitDropzone");
    const splitPanel = $("#splitFilePanel");
    const splitName = $("#splitFileName");
    const splitPageCount = $("#splitPageCount");
    const splitPreview = $("#splitPreview");
    const splitPreviewLink = $("#splitPreviewLink");
    const splitRanges = $("#splitPageRanges");
    const splitRemove = $("#splitRemoveButton");
    const splitButton = $("#splitStartButton");
    const splitStatus = $("#splitStatus");
    const splitResults = $("#splitResults");
    const splitResultsList = $("#splitResultsList");
    let splitFile = null;
    let splitPages = 0;
    let splitPreviewUrl = "";
    let splitOutputUrls = [];
    let splitting = false;
    let readingSplit = false;

    function clearSplitOutputs() {
      splitOutputUrls.forEach(url => URL.revokeObjectURL(url));
      splitOutputUrls = [];
      splitResultsList.replaceChildren();
      splitResults.hidden = true;
    }

    function clearSplitSelection() {
      splitFile = null;
      splitPages = 0;
      splitInput.value = "";
      splitInput.disabled = false;
      splitPanel.hidden = true;
      splitName.textContent = "";
      splitPageCount.textContent = "";
      splitRanges.value = "";
      splitPreview.removeAttribute("src");
      splitPreviewLink.removeAttribute("href");
      if (splitPreviewUrl) URL.revokeObjectURL(splitPreviewUrl);
      splitPreviewUrl = "";
      splitButton.disabled = true;
      splitRemove.disabled = false;
      clearSplitOutputs();
      clearStatus(splitStatus);
    }

    async function selectSplitPdf(file) {
      if (splitting || readingSplit) return;
      clearSplitSelection();
      if (!file) return;

      const allowedTypes = ["application/pdf", "application/x-pdf", "application/octet-stream"];
      if (!file.name.toLowerCase().endsWith(".pdf") || (file.type && !allowedTypes.includes(file.type))) {
        setStatus(splitStatus, "Choose a PDF file.", "error");
        return;
      }
      if (!file.size) {
        setStatus(splitStatus, "The selected PDF is empty.", "error");
        return;
      }
      if (file.size > 50 * 1024 * 1024) {
        setStatus(splitStatus, "Choose a PDF smaller than 50 MB.", "error");
        return;
      }

      readingSplit = true;
      splitInput.disabled = true;
      setStatus(splitStatus, "Reading your PDF…", "loading");
      try {
        const pdfLib = await loadPdfLib();
        const document = await pdfLib.PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
        const pageCount = document.getPageCount();
        if (!pageCount) throw new Error("This PDF does not contain any pages.");

        splitFile = file;
        splitPages = pageCount;
        splitName.textContent = file.name;
        splitPageCount.textContent = `${pageCount} ${pageCount === 1 ? "page" : "pages"} · ${formatFileSize(file.size)}`;
        splitRanges.value = `1-${pageCount}`;
        splitPreviewUrl = URL.createObjectURL(file);
        splitPreview.src = `${splitPreviewUrl}#page=1&toolbar=1`;
        splitPreviewLink.href = splitPreviewUrl;
        splitPanel.hidden = false;
        splitButton.disabled = false;
        setStatus(splitStatus, "PDF ready. Enter the pages or ranges you want to split.", "success");
      } catch (error) {
        setStatus(splitStatus, `Could not read the PDF: ${getErrorMessage(error, "Check that the file is a valid PDF.")}`, "error");
      } finally {
        readingSplit = false;
        splitInput.disabled = splitting;
      }
    }

    function parsePageRanges(value, pageCount) {
      const parts = value.split(",").map(part => part.trim());
      if (!value.trim() || parts.some(part => !part)) {
        throw new Error("Enter one or more page numbers or ranges, separated by commas.");
      }

      return parts.map(part => {
        const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
        if (!match) throw new Error(`“${part}” is not a valid page number or range.`);
        const start = Number(match[1]);
        const end = match[2] ? Number(match[2]) : start;
        if (start < 1 || end < start || end > pageCount) {
          throw new Error(`“${part}” is outside the available pages (1–${pageCount}).`);
        }
        return { start, end };
      });
    }

    function setSplitBusy(isBusy) {
      splitting = isBusy;
      splitInput.disabled = isBusy;
      splitRemove.disabled = isBusy;
      splitRanges.disabled = isBusy;
      splitButton.disabled = isBusy || !splitFile;
      splitButton.textContent = isBusy ? "Splitting PDF…" : "Split PDF";
    }

    async function splitSelectedPdf() {
      if (!splitFile || splitting) return;
      let ranges;
      try {
        ranges = parsePageRanges(splitRanges.value, splitPages);
      } catch (error) {
        setStatus(splitStatus, error.message, "error");
        return;
      }

      const selectedFile = splitFile;
      clearSplitOutputs();
      setSplitBusy(true);
      try {
        const pdfLib = await loadPdfLib();
        const source = await pdfLib.PDFDocument.load(new Uint8Array(await selectedFile.arrayBuffer()));
        const baseName = safeFileName(selectedFile.name);

        for (const [index, range] of ranges.entries()) {
          setStatus(splitStatus, `Creating PDF ${index + 1} of ${ranges.length}…`, "loading");
          await new Promise(resolve => requestAnimationFrame(resolve));
          const output = await pdfLib.PDFDocument.create();
          const pageIndexes = Array.from({ length: range.end - range.start + 1 }, (_value, offset) => range.start - 1 + offset);
          const pages = await output.copyPages(source, pageIndexes);
          pages.forEach(page => output.addPage(page));
          const bytes = await output.save({ useObjectStreams: true });
          if (!bytes.length) throw new Error(`The PDF for pages ${range.start}-${range.end} could not be generated.`);

          const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
          splitOutputUrls.push(url);
          const label = range.start === range.end ? `Page ${range.start}` : `Pages ${range.start}–${range.end}`;
          const item = document.createElement("li");
          const name = document.createElement("span");
          name.className = "pdf-result-name";
          name.textContent = label;
          const download = document.createElement("a");
          download.className = "pdf-result-download";
          download.href = url;
          download.download = `${baseName}-pages-${range.start}${range.end === range.start ? "" : `-${range.end}`}.pdf`;
          download.textContent = "Download PDF";
          item.append(name, download);
          splitResultsList.append(item);
        }

        splitResults.hidden = false;
        setStatus(splitStatus, `${ranges.length} separate ${ranges.length === 1 ? "PDF is" : "PDFs are"} ready to download.`, "success");
      } catch (error) {
        clearSplitOutputs();
        setStatus(splitStatus, `Split failed: ${getErrorMessage(error, "The PDF could not be split.")}`, "error");
      } finally {
        setSplitBusy(false);
      }
    }

    splitInput.addEventListener("change", () => {
      const file = splitInput.files && splitInput.files[0];
      splitInput.value = "";
      selectSplitPdf(file);
    });
    registerDropzone(splitDropzone, files => selectSplitPdf(files[0]));
    splitRemove.addEventListener("click", clearSplitSelection);
    splitRanges.addEventListener("input", () => {
      clearSplitOutputs();
      clearStatus(splitStatus);
    });
    splitButton.addEventListener("click", splitSelectedPdf);
    window.addEventListener("beforeunload", () => {
      if (splitPreviewUrl) URL.revokeObjectURL(splitPreviewUrl);
      clearSplitOutputs();
    });
  }

  const imageInput = $("#imagePdfInput");
  if (imageInput) {
    const imageDropzone = $("#imageDropzone");
    const imagePanel = $("#imageFilePanel");
    const imageList = $("#imageFileList");
    const imageCount = $("#imageFileCount");
    const imageClear = $("#imageClearButton");
    const convertButton = $("#imageConvertButton");
    const imageDownload = $("#imageDownloadButton");
    const imageStatus = $("#imageStatus");
    let selectedImages = [];
    let imageOutputUrl = "";
    let converting = false;
    let draggedImageIndex = -1;

    function clearImageDownload() {
      if (imageOutputUrl) URL.revokeObjectURL(imageOutputUrl);
      imageOutputUrl = "";
      imageDownload.removeAttribute("href");
      imageDownload.hidden = true;
    }

    function clearImages() {
      selectedImages.forEach(image => URL.revokeObjectURL(image.url));
      selectedImages = [];
      imageInput.value = "";
      clearImageDownload();
      clearStatus(imageStatus);
      renderImages();
    }

    function makeImageAction(label, action, index, text, disabled = false) {
      const button = document.createElement("button");
      button.className = action === "remove" ? "merge-remove-button" : "merge-order-button";
      button.type = "button";
      button.dataset.imageAction = action;
      button.dataset.imageIndex = String(index);
      button.setAttribute("aria-label", `${label} ${selectedImages[index].file.name}`);
      button.textContent = text;
      button.disabled = disabled || converting;
      return button;
    }

    function renderImages() {
      imageList.replaceChildren();
      imagePanel.hidden = selectedImages.length === 0;
      imageCount.textContent = String(selectedImages.length);
      selectedImages.forEach((image, index) => {
        const item = document.createElement("li");
        item.className = "image-file-item";
        item.draggable = !converting;
        item.dataset.imageIndex = String(index);

        const preview = document.createElement("img");
        preview.className = "image-file-preview";
        preview.src = image.url;
        preview.alt = `${image.file.name} preview`;

        const details = document.createElement("span");
        details.className = "merge-file-details";
        const name = document.createElement("strong");
        name.className = "merge-file-name";
        name.title = image.file.name;
        name.textContent = image.file.name;
        const size = document.createElement("small");
        size.className = "merge-file-size";
        size.textContent = formatFileSize(image.file.size);
        details.append(name, size);

        const actions = document.createElement("span");
        actions.className = "merge-file-actions";
        actions.append(
          makeImageAction("Move up", "up", index, "↑", index === 0),
          makeImageAction("Move down", "down", index, "↓", index === selectedImages.length - 1),
          makeImageAction("Remove", "remove", index, "×")
        );
        item.append(preview, details, actions);
        imageList.append(item);
      });

      imageInput.disabled = converting;
      imageClear.disabled = converting || selectedImages.length === 0;
      convertButton.disabled = converting || selectedImages.length === 0;
      convertButton.textContent = converting ? "Converting…" : "Convert to PDF";
    }

    function addImages(fileCollection) {
      if (converting) return;
      const issues = [];
      const accepted = [];

      for (const file of Array.from(fileCollection)) {
        const extension = file.name.toLowerCase().split(".").pop();
        const supportedExtension = ["jpg", "jpeg", "png"].includes(extension);
        const supportedType = !file.type || ["image/jpeg", "image/png"].includes(file.type);
        if (!supportedExtension || !supportedType) {
          issues.push(`${file.name}: choose a JPG, JPEG, or PNG image.`);
        } else if (!file.size) {
          issues.push(`${file.name}: the image is empty.`);
        } else if (file.size > 20 * 1024 * 1024) {
          issues.push(`${file.name}: images must be 20 MB or smaller.`);
        } else if (selectedImages.length + accepted.length >= 20) {
          issues.push("You can add up to 20 images.");
          break;
        } else {
          accepted.push(file);
        }
      }

      if (accepted.length) {
        clearImageDownload();
        selectedImages.push(...accepted.map(file => ({ file, url: URL.createObjectURL(file) })));
        renderImages();
      }
      if (issues.length) {
        setStatus(imageStatus, issues.slice(0, 3).join(" "), "error");
      } else if (accepted.length) {
        setStatus(imageStatus, `${accepted.length} ${accepted.length === 1 ? "image" : "images"} added. Drag to reorder, or use the arrow buttons.`, "success");
      }
    }

    function moveImage(fromIndex, toIndex) {
      if (converting || fromIndex === toIndex || fromIndex < 0 || toIndex < 0 ||
        fromIndex >= selectedImages.length || toIndex >= selectedImages.length) return;
      const [image] = selectedImages.splice(fromIndex, 1);
      selectedImages.splice(toIndex, 0, image);
      clearImageDownload();
      renderImages();
      setStatus(imageStatus, "Image order updated.", "success");
    }

    function setImageBusy(isBusy) {
      converting = isBusy;
      renderImages();
    }

    async function convertImagesToPdf() {
      if (!selectedImages.length || converting) return;
      clearImageDownload();
      setImageBusy(true);
      try {
        const pdfLib = await loadPdfLib();
        const pdf = await pdfLib.PDFDocument.create();
        const a4 = { width: 595.28, height: 841.89 };

        for (const [index, image] of selectedImages.entries()) {
          setStatus(imageStatus, `Adding image ${index + 1} of ${selectedImages.length}…`, "loading");
          await new Promise(resolve => requestAnimationFrame(resolve));
          const bytes = new Uint8Array(await image.file.arrayBuffer());
          const isPng = image.file.type === "image/png" || /\.png$/i.test(image.file.name);
          const embeddedImage = isPng ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
          const pageSize = embeddedImage.width > embeddedImage.height
            ? { width: a4.height, height: a4.width }
            : a4;
          const margin = 36;
          const scale = Math.min(
            (pageSize.width - margin * 2) / embeddedImage.width,
            (pageSize.height - margin * 2) / embeddedImage.height
          );
          const width = embeddedImage.width * scale;
          const height = embeddedImage.height * scale;
          const page = pdf.addPage([pageSize.width, pageSize.height]);
          page.drawImage(embeddedImage, {
            x: (pageSize.width - width) / 2,
            y: (pageSize.height - height) / 2,
            width,
            height
          });
        }

        const bytes = await pdf.save({ useObjectStreams: true });
        if (!bytes.length) throw new Error("The PDF could not be generated.");
        imageOutputUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
        imageDownload.href = imageOutputUrl;
        imageDownload.download = `${safeFileName(selectedImages[0].file.name)}-images.pdf`;
        imageDownload.hidden = false;
        setStatus(imageStatus, `Conversion complete. Your PDF contains ${selectedImages.length} ${selectedImages.length === 1 ? "page" : "pages"}.`, "success");
      } catch (error) {
        setStatus(imageStatus, `Conversion failed: ${getErrorMessage(error, "The images could not be converted.")}`, "error");
      } finally {
        setImageBusy(false);
      }
    }

    imageInput.addEventListener("change", () => {
      addImages(imageInput.files);
      imageInput.value = "";
    });
    registerDropzone(imageDropzone, addImages);
    imageClear.addEventListener("click", clearImages);
    convertButton.addEventListener("click", convertImagesToPdf);
    imageList.addEventListener("click", event => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest("[data-image-action]");
      if (!button || converting) return;
      const index = Number(button.dataset.imageIndex);
      const action = button.dataset.imageAction;
      if (action === "remove" && Number.isInteger(index) && index >= 0 && index < selectedImages.length) {
        URL.revokeObjectURL(selectedImages[index].url);
        selectedImages.splice(index, 1);
        clearImageDownload();
        renderImages();
        setStatus(imageStatus, "Image removed.", "success");
      } else if (action === "up") {
        moveImage(index, index - 1);
      } else if (action === "down") {
        moveImage(index, index + 1);
      }
    });
    imageList.addEventListener("dragstart", event => {
      const item = event.target instanceof Element ? event.target.closest(".image-file-item") : null;
      if (!item || converting) return;
      draggedImageIndex = Number(item.dataset.imageIndex);
      item.classList.add("is-dragging");
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(draggedImageIndex));
      }
    });
    imageList.addEventListener("dragover", event => {
      if (event.target instanceof Element && event.target.closest(".image-file-item")) event.preventDefault();
    });
    imageList.addEventListener("drop", event => {
      const item = event.target instanceof Element ? event.target.closest(".image-file-item") : null;
      if (!item || converting) return;
      event.preventDefault();
      moveImage(draggedImageIndex, Number(item.dataset.imageIndex));
      draggedImageIndex = -1;
    });
    imageList.addEventListener("dragend", event => {
      const item = event.target instanceof Element ? event.target.closest(".image-file-item") : null;
      item?.classList.remove("is-dragging");
      draggedImageIndex = -1;
    });
    window.addEventListener("beforeunload", () => {
      selectedImages.forEach(image => URL.revokeObjectURL(image.url));
      clearImageDownload();
    });
    renderImages();
  }
})();
