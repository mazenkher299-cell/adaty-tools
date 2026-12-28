/* ==========================================================================
   Images to PDF Converter (100% Client-Side via Vendored jsPDF)
   ========================================================================== */

(() => {
  const dropzone = document.getElementById("pdfDropzone");
  const fileInput = document.getElementById("pdfFileInput");
  const listWrap = document.getElementById("pdfImagesList");
  const countBadge = document.getElementById("pdfCountBadge");
  const pageSizeSelect = document.getElementById("pdfPageSize");
  const orientationSelect = document.getElementById("pdfOrientation");
  const marginSelect = document.getElementById("pdfMargin");
  const qualityRange = document.getElementById("pdfQuality");
  const qualityVal = document.getElementById("pdfQualityVal");
  const filenameInput = document.getElementById("pdfFilename");
  const generateBtn = document.getElementById("pdfGenerateBtn");
  const clearBtn = document.getElementById("pdfClearBtn");
  const emptyHint = document.getElementById("pdfEmptyHint");

  if (!dropzone || !fileInput) return;

  const items = [];
  let nextId = 1;

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function syncUI() {
    const hasItems = items.length > 0;
    countBadge.textContent = String(items.length);
    generateBtn.disabled = !hasItems;
    clearBtn.disabled = !hasItems;
    emptyHint.classList.toggle("hidden", hasItems);
    listWrap.classList.toggle("hidden", !hasItems);

    listWrap.innerHTML = "";
    items.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "pdf-item";

      const thumb = document.createElement("img");
      thumb.src = item.url;
      thumb.alt = item.name;
      thumb.className = "pdf-thumb";

      const info = document.createElement("div");
      info.className = "pdf-item-info";
      const title = document.createElement("div");
      title.className = "pdf-item-name";
      title.textContent = `${idx + 1}. ${item.name}`;
      const meta = document.createElement("div");
      meta.className = "pdf-item-meta";
      meta.textContent = `${item.w}×${item.h} px • ${formatSize(item.size)}`;
      info.appendChild(title);
      info.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "pdf-item-actions";

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "icon-btn btn-mini";
      upBtn.textContent = "↑";
      upBtn.disabled = idx === 0;
      upBtn.setAttribute("aria-label", "Move up");
      upBtn.addEventListener("click", () => {
        const tmp = items[idx - 1];
        items[idx - 1] = items[idx];
        items[idx] = tmp;
        syncUI();
      });

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "icon-btn btn-mini";
      downBtn.textContent = "↓";
      downBtn.disabled = idx === items.length - 1;
      downBtn.setAttribute("aria-label", "Move down");
      downBtn.addEventListener("click", () => {
        const tmp = items[idx + 1];
        items[idx + 1] = items[idx];
        items[idx] = tmp;
        syncUI();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-btn btn-mini btn-del";
      delBtn.textContent = "×";
      delBtn.setAttribute("aria-label", "Remove");
      delBtn.addEventListener("click", () => {
        URL.revokeObjectURL(item.url);
        items.splice(idx, 1);
        syncUI();
      });

      actions.appendChild(upBtn);
      actions.appendChild(downBtn);
      actions.appendChild(delBtn);

      row.appendChild(thumb);
      row.appendChild(info);
      row.appendChild(actions);
      listWrap.appendChild(row);
    });
  }

  function addFiles(fileList) {
    const valid = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!valid.length) return;

    valid.forEach((file) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        items.push({
          id: nextId++,
          name: file.name,
          size: file.size,
          url,
          w: img.naturalWidth,
          h: img.naturalHeight,
          img
        });
        syncUI();
      };
      img.src = url;
    });
  }

  function toJpegDataUrl(img, quality) {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/jpeg", quality);
  }

  function generatePdf() {
    if (!items.length || !window.jspdf || !window.jspdf.jsPDF) {
      window.adatyToast("PDF library not loaded.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const pageMode = pageSizeSelect.value; // a4 | letter | fit
    const orientMode = orientationSelect.value; // auto | p | l
    const margin = parseFloat(marginSelect.value) || 0;
    const quality = Math.max(0.3, Math.min(1, parseInt(qualityRange.value, 10) / 100));

    generateBtn.disabled = true;
    const origLabel = generateBtn.textContent;
    generateBtn.textContent = window.adatyT("pdfWorking");

    setTimeout(() => {
      try {
        let doc = null;

        items.forEach((item, index) => {
          const isLandscape = item.w > item.h;
          const imgRatio = item.w / item.h;
          const dataUrl = toJpegDataUrl(item.img, quality);

          if (pageMode === "fit") {
            // Convert px to mm at ~150 dpi so PDF pages stay crisp and reasonable
            const pageW = Math.max(40, (item.w * 25.4) / 150) + margin * 2;
            const pageH = Math.max(40, (item.h * 25.4) / 150) + margin * 2;
            const orient = pageW > pageH ? "l" : "p";

            if (index === 0) {
              doc = new jsPDF({ orientation: orient, unit: "mm", format: [pageW, pageH] });
            } else {
              doc.addPage([pageW, pageH], orient);
            }
            doc.addImage(dataUrl, "JPEG", margin, margin, pageW - margin * 2, pageH - margin * 2, undefined, "FAST");
          } else {
            const orient = orientMode === "auto" ? (isLandscape ? "l" : "p") : orientMode;
            if (index === 0) {
              doc = new jsPDF({ orientation: orient, unit: "mm", format: pageMode });
            } else {
              doc.addPage(pageMode, orient);
            }

            const pageW = doc.internal.pageSize.getWidth();
            const pageH = doc.internal.pageSize.getHeight();
            const maxW = Math.max(10, pageW - margin * 2);
            const maxH = Math.max(10, pageH - margin * 2);

            let drawW = maxW;
            let drawH = maxW / imgRatio;
            if (drawH > maxH) {
              drawH = maxH;
              drawW = maxH * imgRatio;
            }
            const x = (pageW - drawW) / 2;
            const y = (pageH - drawH) / 2;
            doc.addImage(dataUrl, "JPEG", x, y, drawW, drawH, undefined, "FAST");
          }
        });

        let rawName = (filenameInput.value || "adaty-images").trim().replace(/\.pdf$/i, "");
        let name = rawName.replace(/[^\w\-\u0600-\u06FF ]+/g, "").trim();
        if (!name) name = "adaty-images";
        name += ".pdf";
        doc.save(name);
        window.adatyToast(window.adatyT("pdfDoneToast"));
      } catch (err) {
        console.error("PDF generation failed:", err);
        window.adatyToast("Could not build PDF — try fewer or smaller images.");
      } finally {
        generateBtn.textContent = origLabel;
        generateBtn.disabled = items.length === 0;
      }
    }, 30);
  }

  dropzone.addEventListener("click", () => fileInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", () => {
    if (fileInput.files?.length) addFiles(fileInput.files);
    fileInput.value = "";
  });

  ["dragenter", "dragover"].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add("is-dragover");
    });
  });
  ["dragleave", "drop"].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove("is-dragover");
    });
  });
  dropzone.addEventListener("drop", (e) => {
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  });

  qualityRange.addEventListener("input", () => {
    qualityVal.textContent = `${qualityRange.value}%`;
  });

  generateBtn.addEventListener("click", generatePdf);
  clearBtn.addEventListener("click", () => {
    items.forEach((it) => URL.revokeObjectURL(it.url));
    items.length = 0;
    syncUI();
  });

  syncUI();
})();
