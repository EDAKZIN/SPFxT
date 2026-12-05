// SPFxT para Spicetify: colores dinámicos desde la portada

(function spfxtTheme() {
  // Configuración inicial
  const DYNAMIC_COLORS = true;
  const COVER_BACKGROUND = true;
  const BG_ID = "spfxt-cover-bg";
  let lastUri = null;

  if (!window.Spicetify?.Player?.data || !document.querySelector(".Root__top-container")) {
    setTimeout(spfxtTheme, 300);
    return;
  }

  // Helpers de color
  function hexToRgb(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }

  function hslToRgb(h, s, l) {
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
  }

  const toHex = (rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("");
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Paleta
  function buildPalette(primaryHex, secondaryHex) {
    const [h, s] = rgbToHsl(hexToRgb(primaryHex));
    const [h2, s2] = rgbToHsl(hexToRgb(secondaryHex || primaryHex));
    const sat = clamp(s, 0, 0.9);
    const tone = (l, sMul = 1, hue = h, baseSat = sat) => hslToRgb(hue, clamp(baseSat * sMul, 0, 1), l);

    return {
      text: tone(0.92, 0.6),
      subtext: tone(0.72, 0.25),
      main: tone(0.05, 0.6),
      "main-elevated": tone(0.08, 0.5),
      highlight: tone(0.11, 0.5),
      "highlight-elevated": tone(0.15, 0.5),
      sidebar: tone(0.05, 0.6),
      player: tone(0.05, 0.6),
      card: tone(0.13, 0.2),
      "selected-row": tone(0.84),
      button: tone(0.84),
      "button-active": tone(0.84, 1, h2, clamp(s2, 0, 0.9)),
      "button-disabled": tone(0.23, 0.15),
      "tab-active": tone(0.13, 0.2),
      notification: tone(0.13, 0.2),
      misc: tone(0.45, 0.15),
    };
  }

  function applyPalette(palette) {
    const root = document.documentElement.style;
    for (const [key, rgb] of Object.entries(palette)) {
      root.setProperty(`--spice-${key}`, toHex(rgb));
      root.setProperty(`--spice-rgb-${key}`, rgb.join(","));
    }
  }

  // Fondo desde la portada
  function ensureBackground() {
    let bg = document.getElementById(BG_ID);
    const host = document.querySelector(".Root__top-container");
    if (!bg && host) {
      bg = document.createElement("div");
      bg.id = BG_ID;
      host.prepend(bg);
    }
    return bg;
  }

  function coverUrl(item) {
    const raw = item?.metadata?.image_xlarge_url || item?.metadata?.image_large_url || item?.metadata?.image_url;
    if (!raw) return null;
    return raw.startsWith("spotify:image:") ? "https://i.scdn.co/image/" + raw.split(":")[2] : raw;
  }

  // Extracción desde canvas
  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }

  async function canvasColors(url) {
    const img = await loadImage(url);
    const size = 48;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    const buckets = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    const avg = [0, 0, 0];
    for (let i = 0; i < data.length; i += 4) {
      const rgb = [data[i], data[i + 1], data[i + 2]];
      avg[0] += rgb[0]; avg[1] += rgb[1]; avg[2] += rgb[2];
      const [h, s, l] = rgbToHsl(rgb);
      const w = s * Math.max(0, 1 - Math.abs(l - 0.5) * 1.6);
      if (w <= 0.02) continue;
      const bucket = buckets[Math.floor(h / 30) % 12];
      bucket.w += w; bucket.r += rgb[0] * w; bucket.g += rgb[1] * w; bucket.b += rgb[2] * w;
    }

    const count = data.length / 4;
    const avgHex = toHex(avg.map((v) => Math.round(v / count)));
    const ranked = buckets.map((b, i) => ({ ...b, i })).filter((b) => b.w > 0).sort((a, b) => b.w - a.w);
    if (!ranked.length || ranked[0].w < count * 0.01) return { primary: avgHex, secondary: avgHex };

    const hexOf = (b) => toHex([b.r / b.w, b.g / b.w, b.b / b.w].map(Math.round));
    const second = ranked.find((b) => Math.min(Math.abs(b.i - ranked[0].i), 12 - Math.abs(b.i - ranked[0].i)) >= 2);
    return { primary: hexOf(ranked[0]), secondary: second ? hexOf(second) : hexOf(ranked[0]) };
  }

  // Extracción con Spicetify
  async function spicetifyColors(uri) {
    const c = await Spicetify.colorExtractor(uri);
    const primary = c?.VIBRANT || c?.PROMINENT || c?.LIGHT_VIBRANT;
    if (!primary) throw new Error("no colors returned");
    return { primary, secondary: c.LIGHT_VIBRANT || c.VIBRANT_NON_ALARMING || primary };
  }

  // Actualizacion
  async function update() {
    const item = Spicetify.Player.data?.item;
    if (!item || item.uri === lastUri) return;
    lastUri = item.uri;

    const url = coverUrl(item);
    if (COVER_BACKGROUND && url) {
      const bg = ensureBackground();
      if (bg) bg.style.backgroundImage = `url("${url}")`;
    }

    if (!DYNAMIC_COLORS) return;
    let colors = null;
    if (url) {
      try {
        colors = await canvasColors(url);
      } catch (e) {
        console.warn("[SPFxT] canvas extract failed, trying Spicetify", e);
      }
    }
    if (!colors) {
      try {
        colors = await spicetifyColors(item.uri);
      } catch (e) {
        console.warn("[SPFxT] Spicetify extract failed", e);
      }
    }
    if (colors && item.uri === lastUri) {
      applyPalette(buildPalette(colors.primary, colors.secondary));
      console.log("[SPFxT] palette", colors);
    }
  }

  document.documentElement.classList.toggle("spfxt-cover-bg", COVER_BACKGROUND);
  Spicetify.Player.addEventListener("songchange", update);
  new MutationObserver(() => {
    if (COVER_BACKGROUND && !document.getElementById(BG_ID)) {
      lastUri = null;
      update();
    }
  }).observe(document.body, { childList: true, subtree: false });
  update();
})();
