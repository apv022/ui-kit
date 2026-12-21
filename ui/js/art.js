// Colour from pictures and seeds.
//   import {artColor, setArtColor, scheme, applyScheme} from '/ui/js/art.js';
//   setArtColor(await artColor(cover.src));     // --ui-art and --ui-art-deep on <html>: the player, the
//                                               // mini player, heroes and the glass backdrop follow
//   applyScheme('#6750a4');                     // Material You roles (--ui-m-*) from any colour, light and dark
//   applyScheme(await artColor(cover.src));     // …or from a picture
// Pictures must be same-origin, data: or blob: (or CORS-enabled), or the canvas can't be read.

const cache = new Map();

/** Resolves [r, g, b]: the average colour weighted toward saturated pixels, capped in lightness so
 *  white text on it stays readable; null if the picture can't be read. Cached by URL. */
export function artColor(src) {
  if (!src) return Promise.resolve(null);
  if (cache.has(src)) return Promise.resolve(cache.get(src));
  return new Promise(resolve => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      let rgb = null;
      try {
        const c = document.createElement('canvas'); c.width = c.height = 24;
        const ctx = c.getContext('2d', {willReadFrequently: true});
        ctx.drawImage(img, 0, 0, 24, 24);
        const d = ctx.getImageData(0, 0, 24, 24).data;
        let r = 0, g = 0, b = 0, w = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 32) continue;
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
          const k = 1 + 4 * (mx - mn) / 255;
          r += d[i] * k; g += d[i + 1] * k; b += d[i + 2] * k; w += k;
        }
        if (w) {
          rgb = [r / w, g / w, b / w];
          const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
          if (lum > 150) rgb = rgb.map(v => v * 150 / lum);
          rgb = rgb.map(v => Math.round(v));
        }
      } catch { rgb = null; /* tainted canvas */ }
      cache.set(src, rgb);
      resolve(rgb);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Sets --ui-art and --ui-art-deep on `target` (default <html>) from [r, g, b]; null clears them. */
export function setArtColor(rgb, target = document.documentElement, {deep = 0.36} = {}) {
  const st = target.style;
  if (!Array.isArray(rgb) || rgb.length !== 3 || !rgb.every(Number.isFinite)) { st.removeProperty('--ui-art'); st.removeProperty('--ui-art-deep'); return; }
  const c = rgb.map(v => Math.min(255, Math.max(0, Math.round(v))));
  st.setProperty('--ui-art', c.join(' '));
  st.setProperty('--ui-art-deep', c.map(v => Math.round(v * deep)).join(' '));
}

// ---- OKLCH, for tonal palettes ----
const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const gam = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
function toOklch([R, G, B]) {
  const r = lin(R), g = lin(G), b = lin(B);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return [L, Math.hypot(a, bb), (Math.atan2(bb, a) * 180 / Math.PI + 360) % 360];
}
function fromOklch(L, C, H) {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
const inGamut = c => c.every(v => v >= -1e-4 && v <= 1 + 1e-4);
// tone (CIE L*, 0..100) to OKLab lightness, exact for greys
const toneL = t => Math.cbrt(t > 8 ? ((t + 16) / 116) ** 3 : t / 903.3);
function tone(h, c, t) {
  const L = toneL(t);
  let lo = 0, hi = c, rgb = fromOklch(L, c, h);
  if (!inGamut(rgb)) { for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (inGamut(fromOklch(L, mid, h))) lo = mid; else hi = mid; } rgb = fromOklch(L, lo, h); }
  return '#' + rgb.map(v => Math.round(Math.min(255, Math.max(0, gam(Math.min(1, Math.max(0, v)))))).toString(16).padStart(2, '0')).join('');
}
const parse = seed => {
  if (Array.isArray(seed)) return seed;
  const m = /^#?([0-9a-f]{6})$/i.exec(String(seed).trim());
  if (!m) return null;
  const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];
};

// Material 3 roles: [palette, light tone, dark tone]
const ROLES = {
  'primary': ['p', 40, 80], 'on-primary': ['p', 100, 20], 'primary-container': ['p', 90, 30], 'on-primary-container': ['p', 10, 90],
  'secondary-container': ['s', 90, 30], 'on-secondary-container': ['s', 10, 90],
  'tertiary': ['t', 40, 80], 'tertiary-container': ['t', 90, 30],
  'surface': ['n', 98, 6], 'surface-container-low': ['n', 96, 10], 'surface-container': ['n', 94, 12],
  'surface-container-high': ['n', 92, 17], 'surface-container-highest': ['n', 90, 22],
  'on-surface': ['n', 10, 90], 'on-surface-variant': ['v', 30, 80], 'outline': ['v', 50, 60], 'outline-variant': ['v', 80, 30],
};

/** Material You scheme from a seed (hex string or [r, g, b]): {light: {role: hex}, dark: {role: hex}}, or null. */
export function scheme(seed) {
  const rgb = parse(seed);
  if (!rgb) return null;
  const [, c0, h] = toOklch(rgb);
  const pc = Math.min(0.16, Math.max(0.09, c0));
  const pal = {p: [h, pc], s: [h, pc * 0.36], t: [(h + 60) % 360, pc * 0.55], n: [h, 0.012], v: [h, 0.022]};
  const out = {light: {}, dark: {}};
  for (const [role, [k, lt, dt]] of Object.entries(ROLES)) {
    const [ph, pcc] = pal[k];
    out.light[role] = tone(ph, pcc, lt); out.dark[role] = tone(ph, pcc, dt);
  }
  return out;
}

/** Applies scheme(seed) as --ui-m-* on `target` (default <html>), for data-ui-look="material". Returns the scheme. */
export function applyScheme(seed, target = document.documentElement) {
  const s = scheme(seed);
  if (!s) { for (const role of Object.keys(ROLES)) target.style.removeProperty('--ui-m-' + role); return null; }
  for (const role of Object.keys(ROLES)) target.style.setProperty('--ui-m-' + role, `light-dark(${s.light[role]}, ${s.dark[role]})`);
  return s;
}
