// Tema SPFxT: adapta colores y fondo a la canción y expone un panel de ajustes.

(function spfxtTheme() {
  const BG_ID = "spfxt-cover-bg";
  const GEAR_ID = "spfxt-settings-gear";
  const KEY_COLOR_MODE = "spfxt-color-mode";
  const KEY_COLOR = "spfxt-color";
  const KEY_BG_MODE = "spfxt-bg-mode";
  const KEY_BG_ID = "spfxt-bg-id";
  const KEY_BG_ORIGIN = "spfxt-bg-origin";
  const KEY_BG_COLOR = "spfxt-bg-color";
  const KEY_BG_BLUR = "spfxt-bg-blur";
  const KEY_BG_BRIGHTNESS = "spfxt-bg-brightness";
  const KEY_BG_SATURATION = "spfxt-bg-saturation";
  const KEY_LANG = "spfxt-lang";
  const KEY_LYRICS_TYPING = "spfxt-lyrics-typing";
  const DEFAULT_COLOR = "#b0e0ff";
  const DEFAULT_BG_COLOR = "#080e16";
  const DEFAULT_LANG = "es";
  const REPO_URL = "https://github.com/EDAKZIN/SPFxT";
  const BG_DB = "spfxt-backgrounds";
  const BG_DB_VERSION = 2;
  const BG_STORE = "images";
  const META_STORE = "meta";
  const SETTINGS_ID = "settings";
  const SETTING_KEYS = [
    KEY_COLOR_MODE,
    KEY_COLOR,
    KEY_BG_MODE,
    KEY_BG_ID,
    KEY_BG_ORIGIN,
    KEY_BG_COLOR,
    KEY_BG_BLUR,
    KEY_BG_BRIGHTNESS,
    KEY_BG_SATURATION,
    KEY_LANG,
    KEY_LYRICS_TYPING,
  ];
  let lastUri = null;
  let dbPromise = null;
  let backupTimer = null;
  let backgroundUrl = null;
  let backgroundToken = 0;
  let backgroundAspect = 0;
  let backgroundKey = "";
  let backgroundMorph = null;

  if (!window.Spicetify?.Player?.data || !document.querySelector(".Root__top-container")) {
    setTimeout(spfxtTheme, 300);
    return;
  }

  function readSetting(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null || value === "" ? fallback : value;
    } catch (e) {
      return fallback;
    }
  }

  function readNumber(key, fallback, min, max) {
    const raw = readSetting(key, "");
    const value = Number(raw);
    if (raw === "" || !Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, value));
  }

  function writeSetting(key, value) {
    try {
      localStorage.setItem(key, value);
      scheduleSettingsBackup();
    } catch (e) {
      console.warn("[SPFxT] no se pudo guardar la configuración", e);
    }
  }

  function loadSettings() {
    const savedColor = readSetting(KEY_COLOR, DEFAULT_COLOR);
    const savedBgColor = readSetting(KEY_BG_COLOR, DEFAULT_BG_COLOR);
    const savedMode = readSetting(KEY_BG_MODE, "cover");
    return {
      colorMode: readSetting(KEY_COLOR_MODE, "dynamic") === "manual" ? "manual" : "dynamic",
      color: isValidHex(savedColor) ? savedColor.toLowerCase() : DEFAULT_COLOR,
      bgMode: ["cover", "image", "color"].includes(savedMode) ? savedMode : "cover",
      bgId: readSetting(KEY_BG_ID, ""),
      bgOrigin: readSetting(KEY_BG_ORIGIN, "local") === "url" ? "url" : "local",
      bgColor: isValidHex(savedBgColor) ? savedBgColor.toLowerCase() : DEFAULT_BG_COLOR,
      blur: readNumber(KEY_BG_BLUR, 18, 0, 40),
      brightness: readNumber(KEY_BG_BRIGHTNESS, 0.95, 0.3, 1.5),
      saturation: readNumber(KEY_BG_SATURATION, 1.4, 0, 2),
      lang: readSetting(KEY_LANG, DEFAULT_LANG) === "en" ? "en" : "es",
      lyricsTyping: readSetting(KEY_LYRICS_TYPING, "1") !== "0",
    };
  }

  const settings = loadSettings();

  function reloadSettings() {
    Object.assign(settings, loadSettings());
  }

  // Textos del panel. Para sumar un idioma, copia una entrada y traduce sus valores.
  const I18N = {
    es: {
      settingsTitle: "configuración",
      settingsAria: "Configuración del tema",
      language: "Idioma",
      close: "Cerrar",
      color: "Color",
      colorMode: "Modo de color",
      dynamic: "Dinámico",
      manual: "Manual",
      plainColor: "Color plano",
      chooseColor: "Elegir color plano",
      background: "Fondo",
      source: "Origen",
      cover: "Portada",
      image: "Imagen",
      solid: "Color",
      imageOrigin: "Origen de la imagen",
      localImages: "Archivo local",
      urlImages: "URL",
      addImages: "Añadir imágenes",
      localHint: "Se guardan en este equipo.",
      urlPlaceholder: "https://...",
      add: "Añadir",
      galleryHint: "Toca una imagen de la galería para usarla.",
      galleryEmpty: "No hay imágenes todavía. Añade una para usarla de fondo.",
      imageName: "Imagen de fondo",
      removeImage: "Quitar imagen",
      bgColor: "Color del fondo",
      chooseBgColor: "Elegir color del fondo",
      blur: "Desenfoque",
      brightness: "Brillo",
      saturation: "Saturación",
      lyrics: "Letras",
      lyricsTyping: "Escribir letras",
      lyricsTypingOn: "La letra se va escribiendo poco a poco al ritmo de la canción, como en una terminal.",
      lyricsTypingOff: "La letra aparece completa de una vez, sin animación.",
      credits: "Créditos",
      creditsText: "Tema creado por",
      invalidUrl: "Escribe una URL de imagen válida.",
      loadError: "No se pudo cargar la imagen desde esa URL.",
    },
    en: {
      settingsTitle: "settings",
      settingsAria: "Theme settings",
      language: "Language",
      close: "Close",
      color: "Color",
      colorMode: "Color mode",
      dynamic: "Dynamic",
      manual: "Manual",
      plainColor: "Plain color",
      chooseColor: "Choose plain color",
      background: "Background",
      source: "Source",
      cover: "Cover",
      image: "Image",
      solid: "Color",
      imageOrigin: "Image source",
      localImages: "Local file",
      urlImages: "URL",
      addImages: "Add images",
      localHint: "Stored on this device.",
      urlPlaceholder: "https://...",
      add: "Add",
      galleryHint: "Select an image from the gallery to use it.",
      galleryEmpty: "No images yet. Add one to use it as background.",
      imageName: "Background image",
      removeImage: "Remove image",
      bgColor: "Background color",
      chooseBgColor: "Choose background color",
      blur: "Blur",
      brightness: "Brightness",
      saturation: "Saturation",
      lyrics: "Lyrics",
      lyricsTyping: "Typewriter lyrics",
      lyricsTypingOn: "Lyrics are typed out little by little as the song plays, like in a terminal.",
      lyricsTypingOff: "Lyrics appear all at once, with no animation.",
      credits: "Credits",
      creditsText: "Theme made by",
      invalidUrl: "Enter a valid image URL.",
      loadError: "Could not load the image from that URL.",
    },
  };

  function t(key) {
    return I18N[settings.lang]?.[key] ?? I18N.es[key] ?? key;
  }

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
    if (!window.indexedDB) return Promise.reject(new Error("IndexedDB no disponible"));
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(BG_DB, BG_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(BG_STORE)) db.createObjectStore(BG_STORE, { keyPath: "id" });
        if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: "id" });
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        resolve(db);
      };
      request.onblocked = () => {
        console.warn("[SPFxT] la galería está bloqueada por otra ventana de Spotify");
      };
      request.onerror = () => {
        dbPromise = null;
        reject(request.error);
      };
    });
    return dbPromise;
  }

  function dbRun(mode, run, storeName = BG_STORE) {
    return openDb().then((db) => new Promise((resolve, reject) => {
      const request = run(db.transaction(storeName, mode).objectStore(storeName));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    })).catch((e) => {
      dbPromise = null;
      throw e;
    });
  }

  async function listBackgrounds() {
    try {
      const all = (await dbRun("readonly", (store) => store.getAll())) || [];
      return all.sort((a, b) => b.added - a.added);
    } catch (e) {
      console.warn("[SPFxT] no se pudo leer la Galería de fondos", e);
      return null;
    }
  }

  async function writeSettingsBackup() {
    const data = { id: SETTINGS_ID };
    for (const key of SETTING_KEYS) {
      const value = readSetting(key, null);
      if (value !== null) data[key] = value;
    }
    try {
      await dbRun("readwrite", (store) => store.put(data), META_STORE);
    } catch (e) {
      // El respaldo es opcional; localStorage sigue siendo la fuente principal.
    }
  }

  function scheduleSettingsBackup() {
    clearTimeout(backupTimer);
    backupTimer = setTimeout(writeSettingsBackup, 500);
  }

  async function restoreSettingsBackup() {
    try {
      const data = await dbRun("readonly", (store) => store.get(SETTINGS_ID), META_STORE);
      if (!data) return;
      for (const key of SETTING_KEYS) {
        if (localStorage.getItem(key) === null && data[key] !== undefined) {
          localStorage.setItem(key, data[key]);
        }
      }
    } catch (e) {
      // Sin respaldo disponible; se conserva lo que haya en localStorage.
    }
  }

  async function reconcileBackground() {
    if (settings.bgMode !== "image") return;
    const current = settings.bgId ? await getBackground(settings.bgId) : null;
    if (current) return;
    const images = await listBackgrounds();
    if (!images) return;
    if (images.length) {
      settings.bgId = images[0].id;
      writeSetting(KEY_BG_ID, settings.bgId);
      return;
    }
    settings.bgId = "";
    writeSetting(KEY_BG_ID, "");
    settings.bgMode = "cover";
    writeSetting(KEY_BG_MODE, "cover");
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

  function isValidImageUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch (e) {
      return false;
    }
  }

  async function addBackgroundFromUrl(value) {
    const url = value.trim();
    let blob = null;
    try {
      const response = await fetch(url, { mode: "cors" });
      const type = response.headers.get("content-type") || "";
      if (response.ok && type.startsWith("image/")) blob = await response.blob();
    } catch (e) {
      // Si el origen no permite descargarla, se usa la URL directamente.
    }
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: url,
      added: Date.now(),
      url,
    };
    if (blob) entry.blob = blob;
    await dbRun("readwrite", (store) => store.put(entry));
    return entry;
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
    }
  }

  function applyBackgroundAppearance() {
    const root = document.documentElement.style;
    root.setProperty("--spfxt-cover-blur", `${settings.blur}px`);
    root.setProperty("--spfxt-cover-brightness", String(settings.brightness));
    root.setProperty("--spfxt-cover-saturation", String(settings.saturation));
  }

  // Las URLs temporales salientes se liberan después del fundido, no antes.
  function releaseBackground() {
    const previous = backgroundUrl;
    backgroundUrl = null;
    if (previous) setTimeout(() => URL.revokeObjectURL(previous), 900);
  }

  // Convierte el color plano en una imagen para conservar la transición de fondo.
  function colorImage(color) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><rect width="1" height="1" fill="${color}"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  // Espera a que la imagen esté decodificada; sin eso el fundido se corta
  // cuando se cambia a una imagen que aún no estaba en memoria.
  function preloadBackground(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const image = new Image();
      const done = () => resolve(
        image.naturalWidth && image.naturalHeight
          ? { width: image.naturalWidth, height: image.naturalHeight }
          : null
      );
      image.onload = () => (image.decode ? image.decode().then(done, done) : done());
      image.onerror = () => resolve(null);
      image.src = src;
    });
  }

  // Al cambiar entre imágenes de la misma proporción, Chromium no interpola el
  // tamaño intrínseco y el fundido queda plano. Se replica la curva de
  // 1500x500 -> 1920x1080: el aspecto visible pasa de 3:1 a 16:9 mientras se funde.
  function startBackgroundMorph(bg) {
    const reference = (1500 / 500) / (16 / 9);
    let from = reference;
    if (backgroundMorph?.effect?.target === bg && backgroundMorph.playState === "running") {
      const current = parseFloat(getComputedStyle(bg).scale);
      if (Number.isFinite(current) && current > 1) from = current;
    }
    const keyframes = [];
    for (let i = 0; i <= 8; i++) {
      const progress = i / 8;
      const width = 1500 + (1920 - 1500) * progress;
      const height = 500 + (1080 - 500) * progress;
      const aspect = width / height / (16 / 9);
      const scale = 1 + (from - 1) * ((aspect - 1) / (reference - 1));
      keyframes.push({ scale: `${scale} 1`, offset: progress });
    }
    if (backgroundMorph) backgroundMorph.cancel();
    backgroundMorph = bg.animate(keyframes, { duration: 800, easing: "ease" });
  }

  async function applyBackground() {
    const token = ++backgroundToken;
    const bg = ensureBackground();
    if (!bg) return;

    const plain = settings.bgMode === "color";
    bg.classList.toggle("spfxt-bg-plain", plain);

    let src = "";
    let key = "";
    if (plain) {
      releaseBackground();
      src = colorImage(settings.bgColor);
      key = `color:${settings.bgColor}`;
    } else if (settings.bgMode === "image" && settings.bgId) {
      const entry = await getBackground(settings.bgId);
      if (token !== backgroundToken) return;
      if (entry?.blob) {
        releaseBackground();
        backgroundUrl = URL.createObjectURL(entry.blob);
        src = backgroundUrl;
        key = `image:${entry.id}`;
      } else if (entry?.url) {
        releaseBackground();
        src = entry.url;
        key = `url:${entry.url}`;
      }
    }
    if (!src && !plain) {
      releaseBackground();
      const cover = coverUrl(Spicetify.Player.data?.item);
      if (cover) {
        src = cover;
        key = `cover:${cover}`;
      }
    }

    const info = await preloadBackground(src);
    if (token !== backgroundToken) return;
    const nextAspect = plain || !info ? 0 : info.width / info.height;
    const sameAspect =
      backgroundAspect > 0 &&
      nextAspect > 0 &&
      Math.abs(backgroundAspect - nextAspect) <= Math.max(backgroundAspect, nextAspect) * 0.01 &&
      key !== backgroundKey;

    bg.style.backgroundColor = "";
    bg.style.backgroundImage = src ? `url("${src}")` : "none";
    if (sameAspect) startBackgroundMorph(bg);
    backgroundAspect = nextAspect;
    backgroundKey = key;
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
    else if (settings.bgMode === "image" && !backgroundUrl) applyBackground();
    if (settings.colorMode === "dynamic") updateDynamic(item);
  }

  // Escritura de la línea activa en los visores de letras (cinema y panel lateral)
  let activeLyricLines = new Set();
  const lyricHostState = new WeakMap();
  const lyricActiveCache = new WeakMap();
  let colorCtx = null;

  // Normaliza colores CSS a hex usando un canvas en memoria; así no se añaden nodos al DOM
  function normalizeCssColor(value) {
    if (!value) return "";
    if (!colorCtx) colorCtx = document.createElement("canvas").getContext("2d");
    // El centinela permite detectar valores que el canvas no reconoce
    colorCtx.fillStyle = "#010203";
    colorCtx.fillStyle = value;
    return colorCtx.fillStyle === "#010203" ? "" : colorCtx.fillStyle;
  }

  function isActiveLyric(line, activeColor) {
    const style = getComputedStyle(line);
    if (style.opacity !== "1") return false;
    // La línea activa no se comporta como enlace; las pasadas y futuras toman ese color al pasar el mouse
    if (style.cursor === "pointer") return false;
    return normalizeCssColor(style.color) === activeColor;
  }

  // Genera un recorte por filas para que el texto aparezca carácter a carácter aunque ocupe varias líneas
  function buildLyricTyping(text) {
    const rect = text.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const rows = [];
    const range = document.createRange();
    const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      for (let i = 0; i < node.length; i++) {
        if (/\s/.test(node.data[i])) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const box = range.getBoundingClientRect();
        if (!box.width || !box.height) continue;
        let row = rows.find((item) => Math.abs(item.top - box.top) < box.height / 2);
        if (!row) {
          row = { top: box.top, start: box.left, end: box.right, chars: 0 };
          rows.push(row);
        }
        row.start = Math.min(row.start, box.left);
        row.end = Math.max(row.end, box.right);
        row.chars++;
      }
    }
    rows.sort((a, b) => a.top - b.top);
    const total = rows.reduce((sum, row) => sum + row.chars, 0);
    if (!total) return null;
    const rowsData = rows.map((row, index) => ({
      top: (index / rows.length) * 100,
      bottom: ((index + 1) / rows.length) * 100,
      start: ((row.start - rect.left) / rect.width) * 100,
      end: ((row.end - rect.left) / rect.width) * 100,
      chars: row.chars,
    }));
    const polygon = (done) => {
      const points = [[0, 0]];
      rowsData.forEach((row, index) => {
        const x = index < done ? row.end : row.start;
        points.push([x, row.top], [x, row.bottom]);
      });
      points.push([0, 100]);
      return `polygon(${points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(", ")})`;
    };
    const keyframes = [{ clipPath: polygon(0), offset: 0 }];
    let acc = 0;
    rowsData.forEach((row, index) => {
      acc += row.chars;
      keyframes.push({ clipPath: polygon(index + 1), offset: acc / total });
    });
    return { keyframes, steps: total, duration: Math.min(1400, Math.max(400, total * 32)) };
  }

  function startLyricTyping(line) {
    line.classList.add("spfxt-lyric-active");
    const text = line.querySelector(".lyrics-lyricsContent-text");
    if (!text) return;
    const frames = buildLyricTyping(text);
    if (!frames) return;
    const animation = text.animate(frames.keyframes, {
      duration: frames.duration,
      easing: `steps(${frames.steps}, end)`,
      fill: "both",
    });
    line.__spfxtTyping = animation;
    // Al terminar se quita el recorte para que el cursor parpadeante quede visible
    animation.onfinish = () => {
      if (line.__spfxtTyping !== animation) return;
      animation.cancel();
      line.__spfxtTyping = null;
    };
  }

  function stopLyricTyping(line) {
    line.classList.remove("spfxt-lyric-active");
    if (line.__spfxtTyping) {
      line.__spfxtTyping.cancel();
      line.__spfxtTyping = null;
    }
  }

  function findActiveLyric(host) {
    const texts = host.querySelectorAll(".lyrics-lyricsContent-text");
    if (!texts.length) return null;
    const sample = texts[0].parentElement;
    if (!sample) return null;
    const cache = lyricActiveCache.get(host) || { raw: "", color: "", index: -1 };
    lyricActiveCache.set(host, cache);

    // La línea activa suele mantenerse varios ticks; se comprueba primero para no recorrer toda la letra
    const current = cache.index >= 0 && cache.index < texts.length ? texts[cache.index].parentElement : null;
    if (current && cache.color && isActiveLyric(current, cache.color)) return current;

    const raw = getComputedStyle(sample).getPropertyValue("--lyrics-color-active").trim();
    if (!raw) return null;
    if (raw !== cache.raw || !cache.color) {
      cache.raw = raw;
      cache.color = normalizeCssColor(raw);
    }
    if (!cache.color) return null;

    // La letra avanza de forma lineal: se busca desde la última posición conocida hacia delante y luego hacia atrás
    const start = cache.index >= 0 && cache.index < texts.length ? cache.index : 0;
    for (let i = start; i < texts.length; i++) {
      const line = texts[i].parentElement;
      if (isActiveLyric(line, cache.color)) {
        cache.index = i;
        return line;
      }
    }
    for (let i = start - 1; i >= 0; i--) {
      const line = texts[i].parentElement;
      if (isActiveLyric(line, cache.color)) {
        cache.index = i;
        return line;
      }
    }
    cache.index = -1;
    return null;
  }

  function markLyricStates(lines, activeLine) {
    if (!activeLine) {
      // Sin línea activa se conserva lo ya revelado para no ocultar la letra al final de la canción
      let hasMarks = false;
      for (const line of lines) {
        if (line.dataset.spfxtLyric === "active") line.dataset.spfxtLyric = "past";
        if (line.dataset.spfxtLyric) hasMarks = true;
      }
      if (!hasMarks) {
        for (const line of lines) delete line.dataset.spfxtLyric;
      }
      return;
    }
    const activeIndex = lines.indexOf(activeLine);
    if (activeIndex < 0) return;
    const activeHasText = !!activeLine.textContent.trim();
    lines.forEach((line, index) => {
      let state = index < activeIndex ? "past" : index === activeIndex ? "active" : "future";
      // Una línea activa vacía (por ejemplo en el outro instrumental) cuenta como pasada
      if (state === "active" && !activeHasText) state = "past";
      if ((line.dataset.spfxtLyric || "") === state) return;
      line.dataset.spfxtLyric = state;
    });
  }

  function clearLyricMarks() {
    for (const line of activeLyricLines) stopLyricTyping(line);
    activeLyricLines = new Set();
    for (const line of document.querySelectorAll("[data-spfxt-lyric]")) delete line.dataset.spfxtLyric;
  }

  function syncActiveLyrics() {
    if (!settings.lyricsTyping) return;
    const active = new Set();
    for (const host of document.querySelectorAll(".Root__cinema-view, .Root__right-sidebar")) {
      const texts = host.querySelectorAll(".lyrics-lyricsContent-text");
      if (!texts.length) {
        host.removeAttribute("data-spfxt-lyric-view");
        continue;
      }
      const lines = [...texts].map((text) => text.parentElement);
      const line = findActiveLyric(host);
      // La vista completa se marca aunque aún no haya activa para no mostrar la letra antes de tiempo.
      // Se usa un atributo porque React reescribe el className de los contenedores.
      const isView = host.classList.contains("Root__cinema-view") || !!line || texts.length > 12;
      host.toggleAttribute("data-spfxt-lyric-view", isView);
      // Las líneas que aún no se cantan quedan ocultas; las pasadas y la activa siguen visibles
      markLyricStates(lines, line);
      if (!line || !line.textContent.trim()) continue;
      active.add(line);
      if (activeLyricLines.has(line)) continue;
      const state = lyricHostState.get(host) || { text: null, at: 0 };
      const now = performance.now();
      // Evita reanimar la misma línea si Spotify vuelve a montar el nodo
      const same = state.text === line.textContent && now - state.at < 4000;
      if (same) {
        line.classList.add("spfxt-lyric-active");
        continue;
      }
      lyricHostState.set(host, { text: line.textContent, at: now });
      startLyricTyping(line);
    }
    for (const line of activeLyricLines) {
      if (!active.has(line)) stopLyricTyping(line);
    }
    activeLyricLines = active;
  }

  function applyLyricsTyping() {
    document.documentElement.classList.toggle("spfxt-lyrics-typing", settings.lyricsTyping);
    if (settings.lyricsTyping) {
      syncActiveLyrics();
      return;
    }
    // Al desactivarlo, las letras vuelven a mostrarse completas y sin animación
    clearLyricMarks();
    for (const host of document.querySelectorAll(".Root__cinema-view, .Root__right-sidebar")) {
      host.removeAttribute("data-spfxt-lyric-view");
    }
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
    button.setAttribute("aria-label", t("settingsAria"));
    button.title = t("settingsAria");
    button.innerHTML = gearSvg;
    button.addEventListener("click", openSettings);
    host.insertBefore(button, anchor);
  }

  function isValidHex(value) {
    return /^#[0-9a-f]{6}$/i.test(value);
  }

  function settingsMarkup() {
    return `
      <div class="spfxt-settings" role="dialog" aria-modal="true" aria-label="${t("settingsAria")}">
        <div class="spfxt-settings-head">
          <span class="spfxt-settings-title">&gt; ${t("settingsTitle")}</span>
          <div class="spfxt-settings-tools">
            <select id="spfxt-lang" class="spfxt-lang" aria-label="${t("language")}">
              <option value="es">ES</option>
              <option value="en">EN</option>
            </select>
            <button type="button" class="spfxt-settings-close" aria-label="${t("close")}">&times;</button>
          </div>
        </div>
        <div class="spfxt-settings-body">
          <section class="spfxt-section">
            <h3 class="spfxt-section-title">${t("color")}</h3>
            <div class="spfxt-row">
              <label for="spfxt-color-mode">${t("colorMode")}</label>
              <select id="spfxt-color-mode" class="spfxt-control">
                <option value="dynamic">${t("dynamic")}</option>
                <option value="manual">${t("manual")}</option>
              </select>
            </div>
            <div class="spfxt-row spfxt-manual-row" ${settings.colorMode === "manual" ? "" : "hidden"}>
              <label for="spfxt-color-input">${t("plainColor")}</label>
              <div class="spfxt-color-control">
                <input id="spfxt-color-input" type="color" value="${settings.color}" aria-label="${t("chooseColor")}">
                <input id="spfxt-color-hex" class="spfxt-control" type="text" maxlength="7" spellcheck="false" value="${settings.color.toUpperCase()}">
              </div>
            </div>
          </section>
          <section class="spfxt-section">
            <h3 class="spfxt-section-title">${t("background")}</h3>
            <div class="spfxt-row">
              <label for="spfxt-bg-mode">${t("source")}</label>
              <select id="spfxt-bg-mode" class="spfxt-control">
                <option value="cover">${t("cover")}</option>
                <option value="image">${t("image")}</option>
                <option value="color">${t("solid")}</option>
              </select>
            </div>
            <div id="spfxt-gallery-wrap" class="spfxt-gallery-wrap" ${settings.bgMode === "image" ? "" : "hidden"}>
              <div class="spfxt-origin-tabs" role="tablist" aria-label="${t("imageOrigin")}">
                <button type="button" class="spfxt-origin-tab" data-origin="local" role="tab">${t("localImages")}</button>
                <button type="button" class="spfxt-origin-tab" data-origin="url" role="tab">${t("urlImages")}</button>
              </div>
              <div class="spfxt-origin-panel" data-origin-panel="local" role="tabpanel">
                <label class="spfxt-upload" for="spfxt-bg-upload">${t("addImages")}</label>
                <input id="spfxt-bg-upload" type="file" accept="image/*" multiple hidden>
                <p class="spfxt-gallery-hint">${t("localHint")}</p>
              </div>
              <div class="spfxt-origin-panel" data-origin-panel="url" role="tabpanel" hidden>
                <div class="spfxt-url-row">
                  <input id="spfxt-bg-url" class="spfxt-control" type="url" placeholder="${t("urlPlaceholder")}" spellcheck="false">
                  <button id="spfxt-bg-url-add" class="spfxt-upload" type="button">${t("add")}</button>
                </div>
                <p id="spfxt-gallery-status" class="spfxt-gallery-status" hidden></p>
              </div>
              <div id="spfxt-gallery" class="spfxt-gallery"></div>
              <p class="spfxt-gallery-hint">${t("galleryHint")}</p>
            </div>
            <div id="spfxt-bg-color-wrap" class="spfxt-row" ${settings.bgMode === "color" ? "" : "hidden"}>
              <label for="spfxt-bg-color-input">${t("bgColor")}</label>
              <div class="spfxt-color-control">
                <input id="spfxt-bg-color-input" type="color" value="${settings.bgColor}" aria-label="${t("chooseBgColor")}">
                <input id="spfxt-bg-color-hex" class="spfxt-control" type="text" maxlength="7" spellcheck="false" value="${settings.bgColor.toUpperCase()}">
              </div>
            </div>
            <div id="spfxt-bg-filters" class="spfxt-bg-filters" ${settings.bgMode === "color" ? "hidden" : ""}>
              <div class="spfxt-row">
                <label for="spfxt-bg-blur">${t("blur")}</label>
                <div class="spfxt-range">
                  <input id="spfxt-bg-blur" type="range" min="0" max="40" step="1" value="${settings.blur}">
                  <output id="spfxt-bg-blur-value">${settings.blur}px</output>
                </div>
              </div>
              <div class="spfxt-row">
                <label for="spfxt-bg-brightness">${t("brightness")}</label>
                <div class="spfxt-range">
                  <input id="spfxt-bg-brightness" type="range" min="30" max="150" step="1" value="${Math.round(settings.brightness * 100)}">
                  <output id="spfxt-bg-brightness-value">${Math.round(settings.brightness * 100)}%</output>
                </div>
              </div>
              <div class="spfxt-row">
                <label for="spfxt-bg-saturation">${t("saturation")}</label>
                <div class="spfxt-range">
                  <input id="spfxt-bg-saturation" type="range" min="0" max="200" step="1" value="${Math.round(settings.saturation * 100)}">
                  <output id="spfxt-bg-saturation-value">${Math.round(settings.saturation * 100)}%</output>
                </div>
              </div>
            </div>
          </section>
          <section class="spfxt-section">
            <h3 class="spfxt-section-title">${t("lyrics")}</h3>
            <p id="spfxt-lyrics-hint" class="spfxt-section-hint">${t(settings.lyricsTyping ? "lyricsTypingOn" : "lyricsTypingOff")}</p>
            <div class="spfxt-row">
              <label for="spfxt-lyrics-typing">${t("lyricsTyping")}</label>
              <input id="spfxt-lyrics-typing" class="spfxt-switch" type="checkbox" role="switch" aria-label="${t("lyricsTyping")}" ${settings.lyricsTyping ? "checked" : ""}>
            </div>
          </section>
          <section class="spfxt-section spfxt-credits">
            <h3 class="spfxt-section-title">${t("credits")}</h3>
            <p>${t("creditsText")} <a class="spfxt-credit-link" href="${REPO_URL}" target="_blank" rel="noopener noreferrer">EDAKZIN</a></p>
          </section>
        </div>
      </div>`;
  }

  // Miniaturas de la galería: se generan una vez y se reutilizan al reabrir los ajustes
  const galleryThumbs = new Map();

  function createThumbnail(blob) {
    return createImageBitmap(blob, { resizeWidth: 240, resizeQuality: "medium" }).then((bitmap) => {
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext("2d").drawImage(bitmap, 0, 0);
      if (bitmap.close) bitmap.close();
      return new Promise((resolve) => {
        // La codificación se hace fuera del hilo principal para no trabar la apertura de los ajustes
        canvas.toBlob((thumb) => resolve(thumb ? URL.createObjectURL(thumb) : ""), "image/webp", 0.8);
      });
    }).catch(() => "");
  }

  function imageThumbnail(entry) {
    if (!entry.blob) return Promise.resolve(entry.url || "");
    if (!galleryThumbs.has(entry.id)) {
      galleryThumbs.set(entry.id, createThumbnail(entry.blob));
    }
    return galleryThumbs.get(entry.id);
  }

  function openSettings() {
    document.getElementById("spfxt-settings-overlay")?.remove();
    const overlay = document.createElement("div");
    overlay.id = "spfxt-settings-overlay";
    overlay.className = "spfxt-settings-overlay";
    overlay.innerHTML = settingsMarkup();
    document.body.appendChild(overlay);

    overlay.querySelectorAll(
      ".spfxt-settings-head > *, .spfxt-section > *:not(.spfxt-gallery-wrap):not(.spfxt-bg-filters), .spfxt-origin-tabs > *, .spfxt-origin-panel > *, .spfxt-bg-filters > *, .spfxt-gallery > *, .spfxt-gallery-wrap > .spfxt-gallery-hint"
    ).forEach((el, i) => {
      el.style.animationDelay = `${Math.min(i * 25, 250)}ms`;
    });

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

    const lang = overlay.querySelector("#spfxt-lang");
    lang.value = settings.lang;
    lang.addEventListener("change", () => {
      settings.lang = lang.value === "en" ? "en" : "es";
      writeSetting(KEY_LANG, settings.lang);
      const gear = document.getElementById(GEAR_ID);
      if (gear) {
        gear.setAttribute("aria-label", t("settingsAria"));
        gear.title = t("settingsAria");
      }
      close();
      openSettings();
    });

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
    const originTabs = overlay.querySelectorAll(".spfxt-origin-tab");
    const originPanels = overlay.querySelectorAll("[data-origin-panel]");
    const upload = overlay.querySelector("#spfxt-bg-upload");
    const urlInput = overlay.querySelector("#spfxt-bg-url");
    const urlAdd = overlay.querySelector("#spfxt-bg-url-add");
    const galleryStatus = overlay.querySelector("#spfxt-gallery-status");
    const bgColorWrap = overlay.querySelector("#spfxt-bg-color-wrap");
    const bgColorInput = overlay.querySelector("#spfxt-bg-color-input");
    const bgColorHex = overlay.querySelector("#spfxt-bg-color-hex");
    const bgFilters = overlay.querySelector("#spfxt-bg-filters");
    const blur = overlay.querySelector("#spfxt-bg-blur");
    const blurValue = overlay.querySelector("#spfxt-bg-blur-value");
    const brightness = overlay.querySelector("#spfxt-bg-brightness");
    const brightnessValue = overlay.querySelector("#spfxt-bg-brightness-value");
    const saturation = overlay.querySelector("#spfxt-bg-saturation");
    const saturationValue = overlay.querySelector("#spfxt-bg-saturation-value");

    bgMode.value = settings.bgMode;

    function syncOrigin() {
      originTabs.forEach((tab) => {
        const active = tab.dataset.origin === settings.bgOrigin;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
      });
      originPanels.forEach((panel) => {
        panel.hidden = panel.dataset.originPanel !== settings.bgOrigin;
      });
    }

    originTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        settings.bgOrigin = tab.dataset.origin === "url" ? "url" : "local";
        writeSetting(KEY_BG_ORIGIN, settings.bgOrigin);
        setStatus("");
        syncOrigin();
      });
    });

    syncOrigin();

    function syncBackgroundVisibility() {
      galleryWrap.hidden = settings.bgMode !== "image";
      bgColorWrap.hidden = settings.bgMode !== "color";
      bgFilters.hidden = settings.bgMode === "color";
    }

    function setStatus(message) {
      galleryStatus.textContent = message;
      galleryStatus.hidden = !message;
    }

    function selectImage(entry, refresh = false) {
      settings.bgId = entry.id;
      settings.bgMode = "image";
      writeSetting(KEY_BG_ID, entry.id);
      writeSetting(KEY_BG_MODE, "image");
      bgMode.value = "image";
      syncBackgroundVisibility();
      applyBackground();
      if (refresh) {
        renderGallery();
        return;
      }
      gallery.querySelectorAll(".spfxt-gallery-item").forEach((item) => {
        item.classList.toggle("is-active", item.dataset.id === entry.id);
      });
    }

    async function renderGallery() {
      const images = (await listBackgrounds()) || [];
      thumbUrls.splice(0).forEach((url) => URL.revokeObjectURL(url));
      gallery.textContent = "";
      if (!images.length) {
        const empty = document.createElement("p");
        empty.className = "spfxt-gallery-empty";
        empty.textContent = t("galleryEmpty");
        gallery.appendChild(empty);
        return;
      }
      for (const image of images) {
        const item = document.createElement("div");
        item.className = "spfxt-gallery-item" + (image.id === settings.bgId ? " is-active" : "");
        item.dataset.id = image.id;

        const thumb = document.createElement("button");
        thumb.type = "button";
        thumb.className = "spfxt-gallery-thumb";
        thumb.title = image.name || t("imageName");
        const img = document.createElement("img");
        img.alt = image.name || "";
        img.decoding = "async";
        img.loading = "lazy";
        thumb.appendChild(img);
        // La miniatura se resuelve aparte para no decodificar la imagen completa al abrir los ajustes
        imageThumbnail(image).then((src) => {
          if (!thumb.isConnected) return;
          if (src) {
            img.src = src;
          } else if (image.blob) {
            const fallback = URL.createObjectURL(image.blob);
            thumbUrls.push(fallback);
            img.src = fallback;
          }
        });
        thumb.addEventListener("click", () => selectImage(image));

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "spfxt-gallery-remove";
        remove.setAttribute("aria-label", t("removeImage"));
        remove.textContent = "\u00d7";
        remove.addEventListener("click", async (e) => {
          e.stopPropagation();
          const wasActive = settings.bgId === image.id;
          const cached = galleryThumbs.get(image.id);
          galleryThumbs.delete(image.id);
          if (cached) cached.then((url) => { if (url) URL.revokeObjectURL(url); });
          await deleteBackground(image.id);
          if (wasActive || !settings.bgId) {
            const remaining = await listBackgrounds();
            if (remaining?.length) {
              selectImage(remaining[0], true);
              return;
            }
            if (remaining) {
              settings.bgMode = "cover";
              writeSetting(KEY_BG_MODE, "cover");
              bgMode.value = "cover";
              syncBackgroundVisibility();
              applyBackground();
            }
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
      syncBackgroundVisibility();
      applyBackground();
    });

    upload.addEventListener("change", async () => {
      const files = Array.from(upload.files || []);
      if (!files.length) return;
      await addBackgrounds(files);
      upload.value = "";
      const images = await listBackgrounds();
      if (images?.length) selectImage(images[0], true);
    });

    urlAdd.addEventListener("click", async () => {
      const value = urlInput.value.trim();
      if (!isValidImageUrl(value)) {
        setStatus(t("invalidUrl"));
        return;
      }
      setStatus("");
      urlAdd.disabled = true;
      try {
        const entry = await addBackgroundFromUrl(value);
        urlInput.value = "";
        selectImage(entry, true);
      } catch (e) {
        setStatus(t("loadError"));
      } finally {
        urlAdd.disabled = false;
      }
    });

    urlInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        urlAdd.click();
      }
    });

    function setBackgroundColor(value) {
      if (!isValidHex(value)) return;
      settings.bgColor = value.toLowerCase();
      bgColorInput.value = settings.bgColor;
      bgColorHex.value = settings.bgColor.toUpperCase();
      writeSetting(KEY_BG_COLOR, settings.bgColor);
      if (settings.bgMode === "color") applyBackground();
    }

    bgColorInput.addEventListener("input", () => setBackgroundColor(bgColorInput.value));

    bgColorHex.addEventListener("change", () => {
      let value = bgColorHex.value.trim();
      if (!value.startsWith("#")) value = "#" + value;
      if (!isValidHex(value)) {
        bgColorHex.value = settings.bgColor.toUpperCase();
        return;
      }
      setBackgroundColor(value);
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

    const lyricsTyping = overlay.querySelector("#spfxt-lyrics-typing");
    const lyricsHint = overlay.querySelector("#spfxt-lyrics-hint");
    lyricsTyping.checked = settings.lyricsTyping;
    lyricsTyping.addEventListener("change", () => {
      settings.lyricsTyping = lyricsTyping.checked;
      writeSetting(KEY_LYRICS_TYPING, settings.lyricsTyping ? "1" : "0");
      lyricsHint.textContent = t(settings.lyricsTyping ? "lyricsTypingOn" : "lyricsTypingOff");
      // Reinicia la animación de aparición para que el cambio de texto se note como en el resto de ajustes
      lyricsHint.style.animation = "none";
      void lyricsHint.offsetWidth;
      lyricsHint.style.animationDelay = "0ms";
      lyricsHint.style.animation = "";
      applyLyricsTyping();
    });

    renderGallery();
  }

  document.documentElement.classList.toggle("spfxt-cover-bg", true);
  Spicetify.Player.addEventListener("songchange", () => {
    refresh();
    // Al cambiar de canción se reclasifican las líneas en cuanto Spotify actualiza el DOM
    if (settings.lyricsTyping) {
      clearLyricMarks();
      syncActiveLyrics();
    }
  });
  new MutationObserver(() => {
    if (!document.getElementById(BG_ID)) {
      lastUri = null;
      refresh();
      applyBackground();
    }
  }).observe(document.body, { childList: true, subtree: false });

  // Sincroniza las letras al instante (antes de pintar) para no mostrar un parpadeo de líneas futuras
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "characterData") {
        if (mutation.target.parentElement?.closest?.(".lyrics-lyricsContent-text")) {
          syncActiveLyrics();
          return;
        }
        continue;
      }
      if (mutation.target.nodeType === 1 && mutation.target.matches?.(".lyrics-lyricsContent-text, [data-spfxt-lyric]")) {
        syncActiveLyrics();
        return;
      }
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches?.(".Root__cinema-view, .Root__right-sidebar, .lyrics-lyricsContent-text") || node.querySelector?.(".Root__cinema-view, .Root__right-sidebar, .lyrics-lyricsContent-text")) {
          syncActiveLyrics();
          return;
        }
      }
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") writeSettingsBackup();
  });

  function withTimeout(promise, ms) {
    return Promise.race([
      promise.catch(() => null),
      new Promise((resolve) => setTimeout(resolve, ms)),
    ]);
  }

  async function bootstrap() {
    // Si localStorage se vació, el respaldo de IndexedDB devuelve la configuración.
    await withTimeout(restoreSettingsBackup(), 1200);
    reloadSettings();
    await withTimeout(reconcileBackground(), 1200);

    applyBackgroundAppearance();
    if (settings.colorMode === "manual") applyManualColor();
    applyLyricsTyping();
    ensureGear();
    refresh();
    setInterval(ensureGear, 1000);
    setInterval(syncActiveLyrics, 200);
    scheduleSettingsBackup();
  }

  applyLyricsTyping();
  bootstrap();
})();
