/* ==========================================================================
   Profile Picture Frame & Ring Maker (1080×1080 Transparent PNG Export)
   ========================================================================== */

(() => {
  const fileInput = document.getElementById("avatarFileInput");
  const uploadBtn = document.getElementById("avatarUploadBtn");
  const shapeBtns = Array.from(document.querySelectorAll("[data-avatar-shape]"));
  const ringBtns = Array.from(document.querySelectorAll("[data-avatar-ring]"));
  const ringWidthRange = document.getElementById("avatarRingWidth");
  const ringWidthVal = document.getElementById("avatarRingWidthVal");
  const gapWidthRange = document.getElementById("avatarGapWidth");
  const gapWidthVal = document.getElementById("avatarGapWidthVal");
  const zoomRange = document.getElementById("avatarZoom");
  const zoomVal = document.getElementById("avatarZoomVal");
  const posXRange = document.getElementById("avatarPosX");
  const posYRange = document.getElementById("avatarPosY");
  const badgeTextInput = document.getElementById("avatarBadgeText");
  const badgeColorInput = document.getElementById("avatarBadgeColor");
  const sampleNote = document.getElementById("avatarSampleNote");
  const downloadBtn = document.getElementById("avatarDownloadBtn");
  const canvas = document.getElementById("avatarCanvas");
  const ctx = canvas.getContext("2d");

  const RING_THEMES = {
    teal: ["#0f766e", "#2dd4bf"],
    sunset: ["#ea580c", "#ec4899"],
    gold: ["#b45309", "#facc15"],
    ocean: ["#1d4ed8", "#06b6d4"],
    midnight: ["#0f172a", "#475569"],
    emerald: ["#047857", "#84cc16"]
  };

  let photo = null;
  let shape = "circle";
  let ringTheme = "teal";

  function traceShape(c, size, pad, kind) {
    const x = pad;
    const y = pad;
    const w = size - pad * 2;
    c.beginPath();
    if (kind === "circle") {
      c.arc(size / 2, size / 2, w / 2, 0, Math.PI * 2);
    } else {
      const r = w * 0.24;
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + w, r);
      c.arcTo(x + w, y + w, x, y + w, r);
      c.arcTo(x, y + w, x, y, r);
      c.arcTo(x, y, x + w, y, r);
    }
    c.closePath();
  }

  function renderTo(targetCanvas, size) {
    const c = targetCanvas.getContext("2d");
    targetCanvas.width = size;
    targetCanvas.height = size;
    c.clearRect(0, 0, size, size);

    const ringPx = Math.round((parseInt(ringWidthRange.value, 10) / 100) * size * 0.14);
    const gapPx = Math.round((parseInt(gapWidthRange.value, 10) / 100) * size * 0.06);
    const outerPad = Math.round(size * 0.03);

    // 1. Outer Ring Fill
    if (ringPx > 0) {
      const [c1, c2] = RING_THEMES[ringTheme] || RING_THEMES.teal;
      const grad = c.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
      c.fillStyle = grad;
      traceShape(c, size, outerPad, shape);
      c.fill();
    }

    // 2. Inner Gap
    if (gapPx > 0) {
      c.fillStyle = "#ffffff";
      traceShape(c, size, outerPad + ringPx, shape);
      c.fill();
    }

    // 3. Clipped Image or Sample Monogram
    const photoPad = outerPad + ringPx + gapPx;
    const innerSize = size - photoPad * 2;
    c.save();
    traceShape(c, size, photoPad, shape);
    c.clip();

    if (photo) {
      const zoom = parseFloat(zoomRange.value) || 1;
      const panX = (parseFloat(posXRange.value) || 0) / 100;
      const panY = (parseFloat(posYRange.value) || 0) / 100;

      const srcRatio = photo.naturalWidth / photo.naturalHeight;
      let drawW = innerSize;
      let drawH = innerSize;
      if (srcRatio > 1) {
        drawW = innerSize * srcRatio;
      } else {
        drawH = innerSize / srcRatio;
      }
      drawW *= zoom;
      drawH *= zoom;

      const dx = photoPad + (innerSize - drawW) / 2 + panX * innerSize * 0.35;
      const dy = photoPad + (innerSize - drawH) / 2 + panY * innerSize * 0.35;
      c.drawImage(photo, dx, dy, drawW, drawH);
    } else {
      const bg = c.createLinearGradient(photoPad, photoPad, photoPad + innerSize, photoPad + innerSize);
      bg.addColorStop(0, "#1e293b");
      bg.addColorStop(1, "#0f172a");
      c.fillStyle = bg;
      c.fillRect(photoPad, photoPad, innerSize, innerSize);

      // Minimal silhouette icon
      c.fillStyle = "rgba(255, 255, 255, 0.22)";
      c.beginPath();
      c.arc(size / 2, photoPad + innerSize * 0.38, innerSize * 0.19, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(size / 2, photoPad + innerSize * 0.9, innerSize * 0.34, innerSize * 0.28, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // 4. Optional Bottom Badge Pill
    const badgeText = badgeTextInput.value.trim().slice(0, 18);
    if (badgeText) {
      const fontSize = Math.round(size * 0.068);
      c.font = `700 ${fontSize}px "IBM Plex Sans Arabic", "IBM Plex Sans", sans-serif`;
      const tw = c.measureText(badgeText).width;
      const pillW = Math.min(size * 0.72, tw + fontSize * 1.3);
      const pillH = fontSize * 1.65;
      const px = (size - pillW) / 2;
      const py = size - pillH - outerPad * 0.85;
      const r = pillH / 2;

      c.save();
      c.shadowColor = "rgba(0,0,0,0.22)";
      c.shadowBlur = size * 0.025;
      c.shadowOffsetY = size * 0.006;

      c.fillStyle = badgeColorInput.value || "#0f766e";
      c.beginPath();
      c.roundRect(px, py, pillW, pillH, r);
      c.fill();
      c.lineWidth = Math.max(2, size * 0.008);
      c.strokeStyle = "#ffffff";
      c.stroke();
      c.restore();

      c.fillStyle = "#ffffff";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(badgeText, size / 2, py + pillH / 2 + size * 0.003, pillW - fontSize * 0.7);
    }
  }

  function render() {
    ringWidthVal.textContent = `${ringWidthRange.value}%`;
    gapWidthVal.textContent = `${gapWidthRange.value}%`;
    zoomVal.textContent = `${parseFloat(zoomRange.value).toFixed(2)}×`;
    renderTo(canvas, 540);
  }

  uploadBtn.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      photo = img;
      zoomRange.value = "1";
      posXRange.value = "0";
      posYRange.value = "0";
      sampleNote.classList.add("hidden");
      URL.revokeObjectURL(url);
      render();
    };
    img.src = url;
  });

  shapeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      shape = btn.dataset.avatarShape;
      shapeBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      render();
    });
  });

  ringBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      ringTheme = btn.dataset.avatarRing;
      ringBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      render();
    });
  });

  [ringWidthRange, gapWidthRange, zoomRange, posXRange, posYRange, badgeTextInput, badgeColorInput].forEach((el) => {
    el.addEventListener("input", render);
  });

  downloadBtn.addEventListener("click", () => {
    const out = document.createElement("canvas");
    renderTo(out, 1080);
    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = "adaty-avatar-1080.png";
    a.click();
    window.adatyToast(window.adatyT("avatarDownloadedToast"));
  });

  render();
})();
