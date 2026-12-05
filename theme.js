// Tema SPFxT: adapta colores y fondo a la canción y expone un panel de ajustes.

(function spfxtTheme() {
  const BG_ID = "spfxt-cover-bg";
  const GEAR_ID = "spfxt-settings-gear";
  const KEY_COLOR_MODE = "spfxt-color-mode";
  const KEY_COLOR = "spfxt-color";
  const KEY_BG_MODE = "spfxt-bg-mode";
  const KEY_BG_ID = "spfxt-bg-id";
  const KEY_BG_BLUR = "spfxt-bg-blur";
  const KEY_BG_BRIGHTNESS = "spfxt-bg-brightness";
  const KEY_BG_SATURATION = "spfxt-bg-saturation";
  const DEFAULT_COLOR = "#b0e0ff";
  const REPO_URL = "https://github.com/EDAKZIN/SPFxT";
  const BG_DB = "spfxt-backgrounds";
  const BG_DB_VERSION = 1;
  const BG_STORE = "images";
  let lastUri = null;
  let dbPromise = null;
  let backgroundUrl = null;
  let backgroundToken = 0;

  if (!window.Spicetify?.Player?.data || !document.querySelector(".Root__top-container")) {
    setTimeout(spfxtTheme, 300);
    return;
  }

  function readSetting(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (e) {
      return fallback;
    }
  }

  function writeSetting(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn("[SPFxT] no se pudo guardar la configuración", e);
    }
  }

  const settings = {
    colorMode: readSetting(KEY_COLOR_MODE, "dynamic"),
    color: readSetting(KEY_COLOR, DEFAULT_COLOR),
    bgMode: readSetting(KEY_BG_MODE, "cover"),
    bgId: readSetting(KEY_BG_ID, ""),
    blur: Number(readSetting(KEY_BG_BLUR, "18")),
    brightness: Number(readSetting(KEY_BG_BRIGHTNESS, "0.95")),
    saturation: Number(readSetting(KEY_BG_SATURATION, "1.4")),
  };

  // Conversión y utilidades de color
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

  // Construcción de la paleta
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

  function applyManualColor() {
    applyPalette(buildPalette(settings.color, settings.color));
  }

  function applyColorMode() {
    if (settings.colorMode === "manual") {
      applyManualColor();
      return;
    }
    lastUri = null;
    refresh();
  }

  // Capa de fondo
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

  // Galería de fondos
  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(BG_DB, BG_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(BG_STORE)) db.createObjectStore(BG_STORE, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }

  function dbRun(mode, run) {
    return openDb().then((db) => new Promise((resolve, reject) => {
      const request = run(db.transaction(BG_STORE, mode).objectStore(BG_STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }));
  }

  async function listBackgrounds() {
    try {
      const all = (await dbRun("readonly", (store) => store.getAll())) || [];
      return all.sort((a, b) => b.added - a.added);
    } catch (e) {
      console.warn("[SPFxT] no se pudo leer la Galería de fondos", e);
      return [];
    }
  }

  async function addBackgrounds(files) {
    for (const file of files) {
      if (!file.type.startsWith("image/")) continue;
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        added: Date.now(),
        blob: file,
      };
      await dbRun("readwrite", (store) => store.put(entry));
    }
  }

  async function getBackground(id) {
    try {
      return await dbRun("readonly", (store) => store.get(id));
    } catch (e) {
      console.warn("[SPFxT] no se pudo leer la imagen de fondo", e);
      return null;
    }
  }

  async function deleteBackground(id) {
    try {
      await dbRun("readwrite", (store) => store.delete(id));
    } catch (e) {
      console.warn("[SPFxT] no se pudo borrar la imagen de fondo", e);
    }
    if (settings.bgId === id) {
      settings.bgId = "";
      writeSetting(KEY_BG_ID, "");
      applyBackground();
    }
  }

  function applyBackgroundAppearance() {
    const root = document.documentElement.style;
    root.setProperty("--spfxt-cover-blur", `${settings.blur}px`);
    root.setProperty("--spfxt-cover-brightness", String(settings.brightness));
    root.setProperty("--spfxt-cover-saturation", String(settings.saturation));
  }

  function releaseBackground() {
    if (backgroundUrl) URL.revokeObjectURL(backgroundUrl);
    backgroundUrl = null;
  }

  async function applyBackground() {
    const token = ++backgroundToken;
    const bg = ensureBackground();
    if (!bg) return;

    if (settings.bgMode === "image" && settings.bgId) {
      const entry = await getBackground(settings.bgId);
      if (token !== backgroundToken) return;
      if (entry?.blob) {
        releaseBackground();
        backgroundUrl = URL.createObjectURL(entry.blob);
        bg.style.backgroundImage = `url("${backgroundUrl}")`;
        return;
      }
    }

    const url = coverUrl(Spicetify.Player.data?.item);
    if (url) {
      releaseBackground();
      bg.style.backgroundImage = `url("${url}")`;
    }
  }

  // Muestreo de colores de la portada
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

  // Respaldo con el extractor de Spicetify
  async function spicetifyColors(uri) {
    const c = await Spicetify.colorExtractor(uri);
    const primary = c?.VIBRANT || c?.PROMINENT || c?.LIGHT_VIBRANT;
    if (!primary) throw new Error("no colors returned");
    return { primary, secondary: c.LIGHT_VIBRANT || c.VIBRANT_NON_ALARMING || primary };
  }

  async function updateDynamic(item) {
    const url = coverUrl(item);
    let colors = null;
    if (url) {
      try {
        colors = await canvasColors(url);
      } catch (e) {
        console.warn("[SPFxT] fallo la extracción desde canvas, probando Spicetify", e);
      }
    }
    if (!colors) {
      try {
        colors = await spicetifyColors(item.uri);
      } catch (e) {
        console.warn("[SPFxT] fallo la extracción con Spicetify", e);
      }
    }
    if (colors && item.uri === lastUri && settings.colorMode === "dynamic") {
      applyPalette(buildPalette(colors.primary, colors.secondary));
    }
  }

  function refresh() {
    const item = Spicetify.Player.data?.item;
    if (!item || item.uri === lastUri) return;
    lastUri = item.uri;
    if (settings.bgMode === "cover") applyBackground();
    else if (!backgroundUrl) applyBackground();
    if (settings.colorMode === "dynamic") updateDynamic(item);
  }

  // Ventana de ajustes y botón de acceso
  const gearSvg = `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="butt" stroke-linejoin="miter">
      <path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065" />
      <path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
    </svg>`;

  function findNotificationsButton() {
    return document.querySelector('[data-testid="notifications-button"]') ||
      document.querySelector('button[aria-label*="otificaci"]') ||
      document.querySelector('button[aria-label*="Notification"]') ||
      document.querySelector('button[aria-label*="Novedades"]') ||
      document.querySelector('button[aria-label*="What\'s New"]') ||
      document.querySelector(".main-globalNav-notificationButton");
  }

  function ensureGear() {
    if (document.getElementById(GEAR_ID)) return;
    const notifications = findNotificationsButton();
    const anchor = notifications ||
      document.querySelector('[data-testid="user-widget-link"]') ||
      document.querySelector(".main-userWidget-box") ||
      document.querySelector(".main-globalNav-profileButton");
    const host = anchor?.parentElement;
    if (!host) return;
    const button = document.createElement("button");
    button.id = GEAR_ID;
    button.type = "button";
    button.className = "spfxt-gear";
    button.setAttribute("aria-label", "Configuración del tema");
    button.title = "Configuración del tema";
    button.innerHTML = gearSvg;
    button.addEventListener("click", openSettings);
    host.insertBefore(button, anchor);
  }

  function isValidHex(value) {
    return /^#[0-9a-f]{6}$/i.test(value);
  }

  function settingsMarkup() {
    return `
      <div class="spfxt-settings" role="dialog" aria-modal="true" aria-label="Configuración del tema">
        <div class="spfxt-settings-head">
          <span class="spfxt-settings-title">&gt; configuración</span>
          <button type="button" class="spfxt-settings-close" aria-label="Cerrar">&times;</button>
        </div>
        <div class="spfxt-settings-body">
          <section class="spfxt-section">
            <h3 class="spfxt-section-title">Color</h3>
            <div class="spfxt-row">
              <label for="spfxt-color-mode">Modo de color</label>
              <select id="spfxt-color-mode" class="spfxt-control">
                <option value="dynamic">Dinámico</option>
                <option value="manual">Manual</option>
              </select>
            </div>
            <div class="spfxt-row spfxt-manual-row" hidden>
              <label for="spfxt-color-input">Color plano</label>
              <div class="spfxt-color-control">
                <input id="spfxt-color-input" type="color" value="${settings.color}" aria-label="Elegir color plano">
                <input id="spfxt-color-hex" class="spfxt-control" type="text" maxlength="7" spellcheck="false" value="${settings.color.toUpperCase()}">
              </div>
            </div>
          </section>
          <section class="spfxt-section">
            <h3 class="spfxt-section-title">Fondo</h3>
            <div class="spfxt-row">
              <label for="spfxt-bg-mode">Origen</label>
              <select id="spfxt-bg-mode" class="spfxt-control">
                <option value="cover">Portada</option>
                <option value="image">Imagen</option>
              </select>
            </div>
            <div id="spfxt-gallery-wrap" class="spfxt-gallery-wrap" ${settings.bgMode === "image" ? "" : "hidden"}>
              <div class="spfxt-gallery-head">
                <label class="spfxt-upload" for="spfxt-bg-upload">Añadir imágenes</label>
                <input id="spfxt-bg-upload" type="file" accept="image/*" multiple hidden>
                <span class="spfxt-gallery-hint">Se guardan en este equipo</span>
              </div>
              <div id="spfxt-gallery" class="spfxt-gallery"></div>
            </div>
            <div class="spfxt-row">
              <label for="spfxt-bg-blur">Desenfoque</label>
              <div class="spfxt-range">
                <input id="spfxt-bg-blur" type="range" min="0" max="40" step="1" value="${settings.blur}">
                <output id="spfxt-bg-blur-value">${settings.blur}px</output>
              </div>
            </div>
            <div class="spfxt-row">
              <label for="spfxt-bg-brightness">Brillo</label>
              <div class="spfxt-range">
                <input id="spfxt-bg-brightness" type="range" min="30" max="150" step="1" value="${Math.round(settings.brightness * 100)}">
                <output id="spfxt-bg-brightness-value">${Math.round(settings.brightness * 100)}%</output>
              </div>
            </div>
            <div class="spfxt-row">
              <label for="spfxt-bg-saturation">Saturación</label>
              <div class="spfxt-range">
                <input id="spfxt-bg-saturation" type="range" min="0" max="200" step="1" value="${Math.round(settings.saturation * 100)}">
                <output id="spfxt-bg-saturation-value">${Math.round(settings.saturation * 100)}%</output>
              </div>
            </div>
          </section>
          <section class="spfxt-section spfxt-credits">
            <h3 class="spfxt-section-title">Créditos</h3>
            <p>Tema creado por <a class="spfxt-credit-link" href="${REPO_URL}" aria-disabled="true" title="El repositorio se publicará próximamente">EDAKZIN</a></p>
          </section>
        </div>
      </div>`;
  }

  function openSettings() {
    document.getElementById("spfxt-settings-overlay")?.remove();
    const overlay = document.createElement("div");
    overlay.id = "spfxt-settings-overlay";
    overlay.className = "spfxt-settings-overlay";
    overlay.innerHTML = settingsMarkup();
    document.body.appendChild(overlay);

    const thumbUrls = [];
    let onKeyDown = null;
    const close = () => {
      if (onKeyDown) document.removeEventListener("keydown", onKeyDown);
      thumbUrls.splice(0).forEach((url) => URL.revokeObjectURL(url));
      overlay.remove();
    };
    onKeyDown = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector(".spfxt-settings-close").addEventListener("click", close);
    overlay.querySelector(".spfxt-credit-link").addEventListener("click", (e) => e.preventDefault());

    const mode = overlay.querySelector("#spfxt-color-mode");
    const manualRow = overlay.querySelector(".spfxt-manual-row");
    const colorInput = overlay.querySelector("#spfxt-color-input");
    const hexInput = overlay.querySelector("#spfxt-color-hex");

    mode.value = settings.colorMode;
    manualRow.hidden = settings.colorMode !== "manual";

    mode.addEventListener("change", () => {
      settings.colorMode = mode.value;
      writeSetting(KEY_COLOR_MODE, settings.colorMode);
      manualRow.hidden = settings.colorMode !== "manual";
      applyColorMode();
    });

    colorInput.addEventListener("input", () => {
      settings.color = colorInput.value;
      hexInput.value = settings.color.toUpperCase();
      writeSetting(KEY_COLOR, settings.color);
      applyManualColor();
    });

    hexInput.addEventListener("change", () => {
      let value = hexInput.value.trim();
      if (!value.startsWith("#")) value = "#" + value;
      if (!isValidHex(value)) {
        hexInput.value = settings.color.toUpperCase();
        return;
      }
      settings.color = value.toLowerCase();
      hexInput.value = settings.color.toUpperCase();
      colorInput.value = settings.color;
      writeSetting(KEY_COLOR, settings.color);
      applyManualColor();
    });

    const bgMode = overlay.querySelector("#spfxt-bg-mode");
    const galleryWrap = overlay.querySelector("#spfxt-gallery-wrap");
    const gallery = overlay.querySelector("#spfxt-gallery");
    const upload = overlay.querySelector("#spfxt-bg-upload");
    const blur = overlay.querySelector("#spfxt-bg-blur");
    const blurValue = overlay.querySelector("#spfxt-bg-blur-value");
    const brightness = overlay.querySelector("#spfxt-bg-brightness");
    const brightnessValue = overlay.querySelector("#spfxt-bg-brightness-value");
    const saturation = overlay.querySelector("#spfxt-bg-saturation");
    const saturationValue = overlay.querySelector("#spfxt-bg-saturation-value");

    bgMode.value = settings.bgMode;
    galleryWrap.hidden = settings.bgMode !== "image";

    async function renderGallery() {
      const images = await listBackgrounds();
      thumbUrls.splice(0).forEach((url) => URL.revokeObjectURL(url));
      gallery.textContent = "";
      if (!images.length) {
        const empty = document.createElement("p");
        empty.className = "spfxt-gallery-empty";
        empty.textContent = "No hay imágenes todavía. Añade una para usarla de fondo.";
        gallery.appendChild(empty);
        return;
      }
      for (const image of images) {
        const item = document.createElement("div");
        item.className = "spfxt-gallery-item" + (image.id === settings.bgId ? " is-active" : "");

        const thumb = document.createElement("button");
        thumb.type = "button";
        thumb.className = "spfxt-gallery-thumb";
        thumb.title = image.name || "Imagen de fondo";
        const url = URL.createObjectURL(image.blob);
        thumbUrls.push(url);
        const img = document.createElement("img");
        img.src = url;
        img.alt = image.name || "";
        thumb.appendChild(img);
        thumb.addEventListener("click", () => {
          settings.bgId = image.id;
          settings.bgMode = "image";
          writeSetting(KEY_BG_ID, image.id);
          writeSetting(KEY_BG_MODE, "image");
          bgMode.value = "image";
          galleryWrap.hidden = false;
          applyBackground();
          renderGallery();
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "spfxt-gallery-remove";
        remove.setAttribute("aria-label", "Quitar imagen");
        remove.textContent = "\u00d7";
        remove.addEventListener("click", async (e) => {
          e.stopPropagation();
          await deleteBackground(image.id);
          if (!settings.bgId && settings.bgMode === "image") {
            settings.bgMode = "cover";
            writeSetting(KEY_BG_MODE, "cover");
            bgMode.value = "cover";
            galleryWrap.hidden = true;
            applyBackground();
          }
          renderGallery();
        });

        item.append(thumb, remove);
        gallery.appendChild(item);
      }
    }

    bgMode.addEventListener("change", () => {
      settings.bgMode = bgMode.value;
      writeSetting(KEY_BG_MODE, settings.bgMode);
      galleryWrap.hidden = settings.bgMode !== "image";
      applyBackground();
    });

    upload.addEventListener("change", async () => {
      const files = Array.from(upload.files || []);
      if (!files.length) return;
      await addBackgrounds(files);
      upload.value = "";
      const images = await listBackgrounds();
      if (!settings.bgId && images.length) {
        settings.bgId = images[0].id;
        writeSetting(KEY_BG_ID, images[0].id);
      }
      settings.bgMode = "image";
      writeSetting(KEY_BG_MODE, "image");
      bgMode.value = "image";
      galleryWrap.hidden = false;
      applyBackground();
      renderGallery();
    });

    blur.addEventListener("input", () => {
      settings.blur = Number(blur.value);
      blurValue.textContent = `${settings.blur}px`;
      writeSetting(KEY_BG_BLUR, String(settings.blur));
      applyBackgroundAppearance();
    });

    brightness.addEventListener("input", () => {
      const percent = Number(brightness.value);
      settings.brightness = percent / 100;
      brightnessValue.textContent = `${percent}%`;
      writeSetting(KEY_BG_BRIGHTNESS, String(settings.brightness));
      applyBackgroundAppearance();
    });

    saturation.addEventListener("input", () => {
      const percent = Number(saturation.value);
      settings.saturation = percent / 100;
      saturationValue.textContent = `${percent}%`;
      writeSetting(KEY_BG_SATURATION, String(settings.saturation));
      applyBackgroundAppearance();
    });

    renderGallery();
  }

  document.documentElement.classList.toggle("spfxt-cover-bg", true);
  Spicetify.Player.addEventListener("songchange", refresh);
  new MutationObserver(() => {
    if (!document.getElementById(BG_ID)) {
      lastUri = null;
      refresh();
      applyBackground();
    }
  }).observe(document.body, { childList: true, subtree: false });
  setInterval(ensureGear, 1000);

  applyBackgroundAppearance();
  if (settings.colorMode === "manual") applyManualColor();
  ensureGear();
  refresh();
})();
