/* ==========================================================================
   Image Compressor & Social Resizer (100% Client-Side Canvas API)
   ========================================================================== */

(() => {
  const dropzone = document.getElementById("imgDropzone");
  const fileInput = document.getElementById("imgFileInput");
  const controlsWrap = document.getElementById("imgControlsWrap");
  const emptyHint = document.getElementById("imgEmptyHint");
  const resultWrap = document.getElementById("imgResultWrap");

  const widthInput = document.getElementById("imgWidthInput");
  const heightInput = document.getElementById("imgHeightInput");
  const lockRatio = document.getElementById("imgLockRatio");
  const fitSelect = document.getElementById("imgFitSelect");
  const formatSelect = document.getElementById("imgFormatSelect");
  const qualitySlider = document.getElementById("imgQualitySlider");
  const qualityValue = document.getElementById("imgQualityValue");
  const qualityField = document.getElementById("imgQualityField");

  const beforeImg = document.getElementById("imgBeforePreview");
  const afterImg = document.getElementById("imgAfterPreview");
  const afterWrap = document.getElementById("imgAfterWrap");
  const compareHandle = document.getElementById("imgCompareHandle");
  const compareRange = document.getElementById("imgCompareRange");

  const statOriginal = document.getElementById("imgStatOriginal");
  const statNew = document.getElementById("imgStatNew");
  const statSaved = document.getElementById("imgStatSaved");
  const dimSummary = document.getElementById("imgDimSummary");

  const downloadBtn = document.getElementById("imgDownloadBtn");
  const resetBtn = document.getElementById("imgResetBtn");
  const presetBtns = Array.from(document.querySelectorAll("[data-img-preset]"));

  const state = {
    file: null,
    fileName: "image",
    origUrl: "",
    newUrl: "",
    newBlob: null,
    imgEl: null,
    origW: 0,
    origH: 0,
    preset: "original",
    renderTimer: null
  };

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB"];
    let val = bytes;
    let i = 0;
    while (val >= 1024 && i < units.length - 1) {
      val /= 1024;
      i++;
    }
    return `${val < 10 && i > 0 ? val.toFixed(2) : val.toFixed(1)} ${units[i]}`;
  }

  function updateQualityVisibility() {
    const isPng = formatSelect.value === "image/png";
    qualityField.style.opacity = isPng ? "0.5" : "1";
    qualitySlider.disabled = isPng;
    qualityValue.textContent = isPng ? "Lossless" : `${qualitySlider.value}%`;
  }

  function setComparePosition(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    afterWrap.style.clipPath = `inset(0 0 0 ${clamped}%)`;
    compareHandle.style.left = `${clamped}%`;
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    if (state.origUrl) URL.revokeObjectURL(state.origUrl);
    state.file = file;
    state.fileName = file.name.replace(/\.[^.]+$/, "") || "image";
    state.origUrl = URL.createObjectURL(file);

    const img = new Image();
    img.onload = () => {
      state.imgEl = img;
      state.origW = img.naturalWidth;
      state.origH = img.naturalHeight;

      widthInput.value = state.origW;
      heightInput.value = state.origH;
      state.preset = "original";
      presetBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.imgPreset === "original"));

      beforeImg.src = state.origUrl;
      statOriginal.textContent = formatBytes(file.size);

      controlsWrap.classList.remove("hidden");
      dropzone.classList.add("hidden");
      emptyHint.classList.add("hidden");
      resultWrap.classList.remove("hidden");

      setComparePosition(50);
      compareRange.value = "50";
      scheduleRender();
    };
    img.src = state.origUrl;
  }

  function scheduleRender() {
    if (!state.imgEl) return;
    clearTimeout(state.renderTimer);
    state.renderTimer = setTimeout(renderOutput, 80);
  }

  function renderOutput() {
    if (!state.imgEl) return;
    const targetW = Math.max(16, Math.min(6000, parseInt(widthInput.value, 10) || state.origW));
    const targetH = Math.max(16, Math.min(6000, parseInt(heightInput.value, 10) || state.origH));
    const mime = formatSelect.value;
    const quality = Math.max(0.1, Math.min(1, parseInt(qualitySlider.value, 10) / 100));
    const fitMode = fitSelect.value;

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");

    if (mime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetW, targetH);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const srcRatio = state.origW / state.origH;
    const dstRatio = targetW / targetH;

    if (fitMode === "cover") {
      let sx = 0, sy = 0, sw = state.origW, sh = state.origH;
      if (srcRatio > dstRatio) {
        sw = state.origH * dstRatio;
        sx = (state.origW - sw) / 2;
      } else {
        sh = state.origW / dstRatio;
        sy = (state.origH - sh) / 2;
      }
      ctx.drawImage(state.imgEl, sx, sy, sw, sh, 0, 0, targetW, targetH);
    } else {
      let dw = targetW, dh = targetH, dx = 0, dy = 0;
      if (srcRatio > dstRatio) {
        dh = targetW / srcRatio;
        dy = (targetH - dh) / 2;
      } else {
        dw = targetH * srcRatio;
        dx = (targetW - dw) / 2;
      }
      if (mime === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.drawImage(state.imgEl, dx, dy, dw, dh);
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        if (state.newUrl) URL.revokeObjectURL(state.newUrl);
        state.newBlob = blob;
        state.newUrl = URL.createObjectURL(blob);
        afterImg.src = state.newUrl;

        statNew.textContent = formatBytes(blob.size);
        const diff = state.file.size - blob.size;
        const pct = state.file.size > 0 ? Math.round((diff / state.file.size) * 100) : 0;

        statSaved.classList.remove("is-saved", "is-larger");
        if (diff >= 0) {
          statSaved.textContent = `-${pct}%`;
          statSaved.classList.add("is-saved");
        } else {
          statSaved.textContent = `+${Math.abs(pct)}%`;
          statSaved.classList.add("is-larger");
        }

        const ext = mime === "image/webp" ? "WEBP" : mime === "image/png" ? "PNG" : "JPG";
        dimSummary.textContent = `${state.origW}×${state.origH}  →  ${targetW}×${targetH} px  •  ${ext}`;
        downloadBtn.disabled = false;
      },
      mime,
      mime === "image/png" ? undefined : quality
    );
  }

  // Event Wiring
  dropzone.addEventListener("click", () => fileInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files[0]) loadFile(fileInput.files[0]);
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
    const file = e.dataTransfer?.files?.[0];
    if (file) loadFile(file);
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      presetBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      const val = btn.dataset.imgPreset;
      state.preset = val;

      if (val === "original" && state.origW) {
        widthInput.value = state.origW;
        heightInput.value = state.origH;
      } else if (val.includes("x")) {
        const [w, h] = val.split("x").map(Number);
        widthInput.value = w;
        heightInput.value = h;
      }
      scheduleRender();
    });
  });

  widthInput.addEventListener("input", () => {
    if (lockRatio.checked && state.origW && state.origH) {
      const w = parseInt(widthInput.value, 10);
      if (w > 0) heightInput.value = Math.round((w * state.origH) / state.origW);
    }
    presetBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.imgPreset === "custom"));
    scheduleRender();
  });

  heightInput.addEventListener("input", () => {
    if (lockRatio.checked && state.origW && state.origH) {
      const h = parseInt(heightInput.value, 10);
      if (h > 0) widthInput.value = Math.round((h * state.origW) / state.origH);
    }
    presetBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.imgPreset === "custom"));
    scheduleRender();
  });

  fitSelect.addEventListener("change", scheduleRender);
  formatSelect.addEventListener("change", () => {
    updateQualityVisibility();
    scheduleRender();
  });
  qualitySlider.addEventListener("input", () => {
    updateQualityVisibility();
    scheduleRender();
  });

  compareRange.addEventListener("input", () => {
    setComparePosition(parseFloat(compareRange.value));
  });

  downloadBtn.addEventListener("click", () => {
    if (!state.newBlob || !state.newUrl) return;
    const ext = formatSelect.value === "image/webp" ? "webp" : formatSelect.value === "image/png" ? "png" : "jpg";
    const a = document.createElement("a");
    a.href = state.newUrl;
    a.download = `${state.fileName}-adaty.${ext}`;
    a.click();
    window.adatyToast(window.adatyT("imgSavedToast"));
  });

  resetBtn.addEventListener("click", () => {
    fileInput.value = "";
    controlsWrap.classList.add("hidden");
    dropzone.classList.remove("hidden");
    resultWrap.classList.add("hidden");
    emptyHint.classList.remove("hidden");
    downloadBtn.disabled = true;
  });

  updateQualityVisibility();
})();
