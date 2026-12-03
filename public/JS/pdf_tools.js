(() => {
  "use strict";

  const MAX_FILES = 5;
  const MAX_FILE_SIZE = 10 * 1024 * 1024;
  const allowedMimeTypes = new Set(["application/pdf", "application/x-pdf", "application/octet-stream"]);
  const fileInput = document.querySelector("#mergePdfInput");
  const dropzone = document.querySelector("#mergeDropzone");
  const filePanel = document.querySelector("#mergeFilePanel");
  const fileList = document.querySelector("#mergeFileList");
  const fileCount = document.querySelector("#mergeFileCount");
  const clearButton = document.querySelector("#mergeClearButton");
  const mergeButton = document.querySelector("#mergeStartButton");
  const downloadLink = document.querySelector("#mergeDownloadButton");
  const status = document.querySelector("#mergeStatus");
  let selectedFiles = [];
  let isMerging = false;
  let downloadUrl = "";
  let dragDepth = 0;

  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function showStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state;
    status.hidden = false;
  }

  function clearStatus() {
    status.textContent = "";
    status.hidden = true;
    delete status.dataset.state;
  }

  function clearDownload() {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = "";
    downloadLink.removeAttribute("href");
    downloadLink.hidden = true;
  }

  function createActionButton(label, action, index, text, disabled = false) {
    const button = document.createElement("button");
    button.className = action === "remove" ? "merge-remove-button" : "merge-order-button";
    button.type = "button";
    button.dataset.fileAction = action;
    button.dataset.fileIndex = String(index);
    button.setAttribute("aria-label", `${label} ${selectedFiles[index].name}`);
    button.textContent = text;
    button.disabled = disabled || isMerging;
    return button;
  }

  function renderFiles() {
    fileList.replaceChildren();
    filePanel.hidden = selectedFiles.length === 0;
    fileCount.textContent = String(selectedFiles.length);

    selectedFiles.forEach((file, index) => {
      const item = document.createElement("li");
      item.className = "merge-file-item";

      const badge = document.createElement("span");
      badge.className = "merge-file-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = "PDF";

      const details = document.createElement("span");
      details.className = "merge-file-details";

      const name = document.createElement("strong");
      name.className = "merge-file-name";
      name.title = file.name;
      name.textContent = file.name;

      const size = document.createElement("small");
      size.className = "merge-file-size";
      size.textContent = formatFileSize(file.size);
      details.append(name, size);

      const actions = document.createElement("span");
      actions.className = "merge-file-actions";
      actions.append(
        createActionButton("Move up", "up", index, "↑", index === 0),
        createActionButton("Move down", "down", index, "↓", index === selectedFiles.length - 1),
        createActionButton("Remove", "remove", index, "×")
      );

      item.append(badge, details, actions);
      fileList.append(item);
    });

    fileInput.disabled = isMerging;
    clearButton.disabled = isMerging || selectedFiles.length === 0;
    mergeButton.disabled = isMerging || selectedFiles.length < 2;
    mergeButton.textContent = isMerging ? "Merging PDFs…" : "Merge PDF";
  }

  function addFiles(fileCollection) {
    if (isMerging) return;

    const incomingFiles = Array.from(fileCollection);
    const acceptedFiles = [];
    const issues = [];

    for (const file of incomingFiles) {
      const hasPdfExtension = file.name.toLowerCase().endsWith(".pdf");
      const hasPdfType = !file.type || allowedMimeTypes.has(file.type);

      if (!hasPdfExtension || !hasPdfType) {
        issues.push(`${file.name}: select a PDF file.`);
      } else if (file.size === 0) {
        issues.push(`${file.name}: the file is empty.`);
      } else if (file.size > MAX_FILE_SIZE) {
        issues.push(`${file.name}: files must be 10 MB or smaller.`);
      } else if (selectedFiles.length + acceptedFiles.length >= MAX_FILES) {
        issues.push(`You can select up to ${MAX_FILES} PDF files.`);
        break;
      } else {
        acceptedFiles.push(file);
      }
    }

    if (acceptedFiles.length) {
      selectedFiles.push(...acceptedFiles);
      clearDownload();
      renderFiles();
    }

    if (issues.length) {
      showStatus(issues.slice(0, 3).join(" "), "error");
    } else if (acceptedFiles.length) {
      showStatus(`${acceptedFiles.length} PDF ${acceptedFiles.length === 1 ? "file" : "files"} added. Arrange the order before merging.`, "success");
    }
  }

  async function readErrorMessage(response) {
    const responseText = await response.text();
    if (!responseText) return `The merge request failed (${response.status}).`;
    try {
      const payload = JSON.parse(responseText);
      if (typeof payload.error === "string" && payload.error) return payload.error;
    } catch {
      return responseText.slice(0, 240);
    }
    return `The merge request failed (${response.status}).`;
  }

  async function mergePdfs() {
    if (isMerging || selectedFiles.length < 2) return;

    clearDownload();
    clearStatus();
    isMerging = true;
    renderFiles();
    showStatus(`Uploading and merging ${selectedFiles.length} PDF files…`, "info");

    try {
      const formData = new FormData();
      selectedFiles.forEach(file => formData.append("pdfs", file, file.name));
      const response = await fetch("/api/pdf/merge", { method: "POST", body: formData });

      if (!response.ok) throw new Error(await readErrorMessage(response));
      if (!(response.headers.get("content-type") || "").includes("application/pdf")) {
        throw new Error("The server returned an unexpected response instead of a PDF.");
      }

      const mergedPdf = await response.blob();
      if (mergedPdf.size === 0) throw new Error("The server returned an empty PDF.");

      downloadUrl = URL.createObjectURL(mergedPdf);
      downloadLink.href = downloadUrl;
      downloadLink.hidden = false;
      showStatus("Your PDFs were merged successfully. Download the combined file below.", "success");
    } catch (error) {
      const message = error instanceof Error ? error.message : "An unexpected error occurred.";
      showStatus(`Merge failed: ${message}`, "error");
    } finally {
      isMerging = false;
      renderFiles();
    }
  }

  fileInput.addEventListener("change", () => {
    addFiles(fileInput.files);
    fileInput.value = "";
  });

  dropzone.addEventListener("dragenter", event => {
    event.preventDefault();
    dragDepth += 1;
    dropzone.classList.add("is-dragging");
  });
  dropzone.addEventListener("dragover", event => event.preventDefault());
  dropzone.addEventListener("dragleave", event => {
    event.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropzone.classList.remove("is-dragging");
  });
  dropzone.addEventListener("drop", event => {
    event.preventDefault();
    dragDepth = 0;
    dropzone.classList.remove("is-dragging");
    addFiles(event.dataTransfer ? event.dataTransfer.files : []);
  });

  fileList.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("[data-file-action]");
    if (!button || isMerging) return;

    const index = Number(button.dataset.fileIndex);
    if (!Number.isInteger(index) || index < 0 || index >= selectedFiles.length) return;

    const action = button.dataset.fileAction;
    if (action === "remove") {
      selectedFiles.splice(index, 1);
    } else if (action === "up" && index > 0) {
      [selectedFiles[index - 1], selectedFiles[index]] = [selectedFiles[index], selectedFiles[index - 1]];
    } else if (action === "down" && index < selectedFiles.length - 1) {
      [selectedFiles[index + 1], selectedFiles[index]] = [selectedFiles[index], selectedFiles[index + 1]];
    } else {
      return;
    }

    clearDownload();
    renderFiles();
    showStatus("PDF order updated. The merged file will follow this order.", "success");
  });

  clearButton.addEventListener("click", () => {
    if (isMerging) return;
    selectedFiles = [];
    clearDownload();
    clearStatus();
    renderFiles();
  });

  mergeButton.addEventListener("click", mergePdfs);
  window.addEventListener("beforeunload", clearDownload);
  renderFiles();
})();