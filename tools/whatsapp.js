/* ==========================================================================
   Direct WhatsApp Link Builder with Live Preview & QR Integration
   ========================================================================== */

(() => {
  const countrySelect = document.getElementById("waCountrySelect");
  const phoneInput = document.getElementById("waPhoneInput");
  const msgInput = document.getElementById("waMsgInput");
  const linkOutput = document.getElementById("waLinkOutput");
  const copyBtn = document.getElementById("waCopyBtn");
  const openBtn = document.getElementById("waOpenBtn");
  const qrBtn = document.getElementById("waMakeQrBtn");

  const previewPhone = document.getElementById("waPreviewPhone");
  const previewBubble = document.getElementById("waPreviewBubble");

  function cleanDigits(val) {
    // Convert Arabic-Indic digits if entered
    const normalized = String(val || "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
    return normalized.replace(/\D/g, "");
  }

  function buildLink() {
    const code = cleanDigits(countrySelect.value);
    let phone = cleanDigits(phoneInput.value);

    // Strip leading zeros for local numbers like 01012345678
    phone = phone.replace(/^0+/, "");

    const fullNumber = phone ? `${code}${phone}` : "";
    const msg = msgInput.value.trim();

    if (!fullNumber) {
      linkOutput.textContent = "https://wa.me/...";
      previewPhone.textContent = `+${code} ...`;
      previewBubble.textContent = msg || window.adatyT("waPreviewEmpty");
      copyBtn.disabled = true;
      openBtn.disabled = true;
      qrBtn.disabled = true;
      return "";
    }

    const url = msg
      ? `https://wa.me/${fullNumber}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/${fullNumber}`;

    linkOutput.textContent = url;
    previewPhone.textContent = `+${fullNumber}`;
    previewBubble.textContent = msg || window.adatyT("waPreviewEmpty");
    copyBtn.disabled = false;
    openBtn.disabled = false;
    qrBtn.disabled = false;
    return url;
  }

  copyBtn.addEventListener("click", async () => {
    const url = buildLink();
    if (!url) {
      window.adatyToast(window.adatyT("waInvalidPhone"));
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    window.adatyToast(window.adatyT("waCopiedToast"));
  });

  openBtn.addEventListener("click", () => {
    const url = buildLink();
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  });

  qrBtn.addEventListener("click", () => {
    const url = buildLink();
    if (!url || typeof window.adatyOpenQrWithUrl !== "function") return;
    window.adatyOpenQrWithUrl(url);
  });

  [countrySelect, phoneInput, msgInput].forEach((el) => {
    el.addEventListener("input", buildLink);
    el.addEventListener("change", buildLink);
  });

  window.addEventListener("adaty:langchange", buildLink);
  buildLink();
})();
