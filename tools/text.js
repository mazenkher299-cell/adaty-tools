/* ==========================================================================
   Social Text, Bio, Arabic Cleaner, Unicode Styler & Hashtag Builder
   ========================================================================== */

(() => {
  const input = document.getElementById("textMainInput");
  const charsOut = document.getElementById("textCharsCount");
  const wordsOut = document.getElementById("textWordsCount");
  const linesOut = document.getElementById("textLinesCount");
  const copyMainBtn = document.getElementById("textCopyMainBtn");
  const clearBtn = document.getElementById("textClearBtn");
  const stylesList = document.getElementById("textStylesList");

  const hashtagInput = document.getElementById("hashtagInput");
  const hashtagOutput = document.getElementById("hashtagOutput");
  const hashtagCount = document.getElementById("hashtagCount");
  const hashtagBuildBtn = document.getElementById("hashtagBuildBtn");
  const hashtagCopyBtn = document.getElementById("hashtagCopyBtn");

  const limits = [
    { key: "igCaption", max: 2200 },
    { key: "igBio", max: 150 },
    { key: "tiktokBio", max: 80 },
    { key: "xPost", max: 280 },
    { key: "ytTitle", max: 100 }
  ];

  // Unicode transformation helper for Latin letters and digits
  function makeOffsetMap(upperStart, lowerStart, digitStart = null, exceptions = {}) {
    const map = { ...exceptions };
    const A = "A".charCodeAt(0);
    const a = "a".charCodeAt(0);
    for (let i = 0; i < 26; i++) {
      const U = String.fromCharCode(A + i);
      const L = String.fromCharCode(a + i);
      if (!(U in map) && upperStart !== null) map[U] = String.fromCodePoint(upperStart + i);
      if (!(L in map) && lowerStart !== null) map[L] = String.fromCodePoint(lowerStart + i);
    }
    if (digitStart !== null) {
      for (let d = 0; d < 10; d++) {
        map[String(d)] = String.fromCodePoint(digitStart + d);
      }
    }
    return map;
  }

  function applyMap(str, map) {
    return Array.from(str).map((ch) => map[ch] || ch).join("");
  }

  const SMALL_CAPS = {
    a: "ᴀ", b: "ʙ", c: "ᴄ", d: "ᴅ", e: "ᴇ", f: "ғ", g: "ɢ", h: "ʜ", i: "ɪ",
    j: "ᴊ", k: "ᴋ", l: "ʟ", m: "ᴍ", n: "ɴ", o: "ᴏ", p: "ᴘ", q: "ǫ", r: "ʀ",
    s: "s", t: "ᴛ", u: "ᴜ", v: "ᴠ", w: "ᴡ", x: "x", y: "ʏ", z: "ᴢ"
  };

  const CIRCLED_MAP = makeOffsetMap(0x24b6, 0x24d0, null, {
    0: "⓪", 1: "①", 2: "②", 3: "③", 4: "④", 5: "⑤", 6: "⑥", 7: "⑦", 8: "⑧", 9: "⑨"
  });

  const FULLWIDTH_MAP = makeOffsetMap(0xff21, 0xff41, 0xff10, { " ": "　" });

  const UNICODE_STYLES = [
    { name: "Bold Sans", map: makeOffsetMap(0x1d5d4, 0x1d5ee, 0x1d7ec) },
    { name: "Bold Serif", map: makeOffsetMap(0x1d400, 0x1d41a, 0x1d7ce) },
    { name: "Italic", map: makeOffsetMap(0x1d434, 0x1d44e, null, { h: "ℎ" }) },
    { name: "Bold Italic", map: makeOffsetMap(0x1d468, 0x1d482) },
    {
      name: "Script / Cursive",
      map: makeOffsetMap(0x1d4d0, 0x1d4ea)
    },
    {
      name: "Double-Struck",
      map: makeOffsetMap(0x1d538, 0x1d552, 0x1d7d8, {
        C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ"
      })
    },
    { name: "Monospace", map: makeOffsetMap(0x1d670, 0x1d68a, 0x1d7f6) },
    { name: "Small Caps", transform: (s) => applyMap(s.toLowerCase(), SMALL_CAPS) },
    { name: "Circled", map: CIRCLED_MAP },
    { name: "Fullwidth Aesthetic", map: FULLWIDTH_MAP }
  ];

  function updateStats() {
    const val = input.value;
    const chars = Array.from(val).length;
    const words = val.trim() ? val.trim().split(/\s+/).length : 0;
    const lines = val ? val.split(/\r\n|\r|\n/).length : 0;

    charsOut.textContent = chars;
    wordsOut.textContent = words;
    linesOut.textContent = lines;

    limits.forEach(({ key, max }) => {
      const box = document.querySelector(`[data-limit="${key}"]`);
      if (!box) return;
      const countEl = box.querySelector(".limit-count");
      const fillEl = box.querySelector(".limit-fill");
      const pct = Math.min(100, (chars / max) * 100);
      countEl.textContent = `${chars}/${max}`;
      fillEl.style.width = `${pct}%`;
      box.classList.toggle("is-over", chars > max);
      box.classList.toggle("is-warn", chars > max * 0.85 && chars <= max);
    });
  }

  function renderStyles() {
    const sampleFallback = window.adatyT("textStylesSample");
    const raw = input.value.trim();
    const hasLatin = /[A-Za-z0-9]/.test(raw);
    const source = hasLatin ? raw.split("\n")[0].slice(0, 80) : sampleFallback;
    const copyLabel = window.adatyT("textBtnCopyShort");

    stylesList.innerHTML = "";
    UNICODE_STYLES.forEach((style) => {
      const converted = style.transform ? style.transform(source) : applyMap(source, style.map);
      const card = document.createElement("div");
      card.className = "style-card";

      const meta = document.createElement("div");
      meta.className = "style-meta";

      const name = document.createElement("div");
      name.className = "style-name";
      name.textContent = style.name;

      const out = document.createElement("div");
      out.className = "style-output";
      out.textContent = converted;

      meta.appendChild(name);
      meta.appendChild(out);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-soft btn-sm";
      btn.textContent = copyLabel;
      btn.addEventListener("click", () => copyText(converted));

      card.appendChild(meta);
      card.appendChild(btn);
      stylesList.appendChild(card);
    });
  }

  async function copyText(str) {
    if (!str) return;
    try {
      await navigator.clipboard.writeText(str);
      window.adatyToast(window.adatyT("textCopiedToast"));
    } catch {
      const ta = document.createElement("textarea");
      ta.value = str;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      window.adatyToast(window.adatyT("textCopiedToast"));
    }
  }

  // Quick cleanup & conversion actions
  document.querySelectorAll("[data-text-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.textAction;
      let val = input.value;
      if (!val) return;

      switch (action) {
        case "igSpace":
          // Replace empty lines with invisible Braille Blank character so IG preserves spacing
          val = val
            .split(/\r\n|\r|\n/)
            .map((line) => (line.trim() === "" ? "\u2800" : line.trimEnd()))
            .join("\n");
          window.adatyToast(window.adatyT("textIgFixedToast"));
          break;
        case "trim":
          val = val
            .split(/\r\n|\r|\n/)
            .map((line) => line.replace(/[ \t]+/g, " ").trim())
            .join("\n")
            .replace(/\n{3,}/g, "\n\n")
            .trim();
          break;
        case "tashkeel":
          val = val.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
          break;
        case "normalize":
          val = val
            .replace(/[أإآٱ]/g, "ا")
            .replace(/ة/g, "ه")
            .replace(/ى/g, "ي")
            .replace(/ؤ/g, "و")
            .replace(/ئ/g, "ي");
          break;
        case "arNum":
          val = val.replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
          break;
        case "enNum":
          val = val.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
          break;
        case "upper":
          val = val.toUpperCase();
          break;
        case "lower":
          val = val.toLowerCase();
          break;
        case "title":
          val = val.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
          break;
      }

      input.value = val;
      updateStats();
      renderStyles();
    });
  });

  // Hashtag Builder
  function buildHashtags() {
    const raw = hashtagInput.value;
    if (!raw.trim()) {
      hashtagOutput.value = "";
      hashtagCount.textContent = "0";
      return;
    }

    const parts = raw
      .split(/[\s,،;؛\n\r]+/)
      .map((token) =>
        token
          .replace(/^#+/, "")
          .replace(/[^\p{L}\p{N}_]/gu, "")
          .trim()
      )
      .filter(Boolean);

    const unique = [];
    const seen = new Set();
    parts.forEach((p) => {
      const key = p.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(`#${p}`);
      }
    });

    hashtagOutput.value = unique.join(" ");
    hashtagCount.textContent = String(unique.length);
  }

  input.addEventListener("input", () => {
    updateStats();
    renderStyles();
  });

  copyMainBtn.addEventListener("click", () => copyText(input.value));
  clearBtn.addEventListener("click", () => {
    input.value = "";
    updateStats();
    renderStyles();
  });

  hashtagBuildBtn.addEventListener("click", buildHashtags);
  hashtagInput.addEventListener("input", buildHashtags);
  hashtagCopyBtn.addEventListener("click", () => copyText(hashtagOutput.value));

  window.addEventListener("adaty:langchange", renderStyles);

  updateStats();
  renderStyles();
})();
