// Appearance preferences: theme, density, text size, accent, look. Stored only after the user changes one,
// and only these five names (no other data). Controls:
//   <select data-ui-pref="theme"><option value="auto">Match device</option><option value="light">…
//   or radio inputs with name/value and data-ui-pref on the fieldset.
// Load prefs-boot.js as a classic script in <head> to apply the stored choice before first paint.

export const KEY = 'ui-prefs';
export const OPTIONS = {
  theme: ['auto', 'light', 'dark'],
  density: ['comfortable', 'compact'],
  text: ['default', 'large', 'larger'],
  accent: ['indigo', 'teal', 'plum', 'rust', 'forest', 'graphite'],
  look: ['expressive', 'glass', 'material'],
};
const ATTR = {theme: 'uiTheme', density: 'uiDensity', text: 'uiText', accent: 'uiAccent', look: 'uiLook'};
const DEFAULT = {theme: 'auto', density: 'comfortable', text: 'default', accent: 'indigo', look: 'expressive'};

export function load(storage = safeStorage()) {
  try {
    const raw = JSON.parse(storage?.getItem(KEY) ?? '{}');
    const out = {...DEFAULT};
    for (const k of Object.keys(OPTIONS)) if (OPTIONS[k].includes(raw[k])) out[k] = raw[k];
    return out;
  } catch { return {...DEFAULT}; }
}

export function apply(prefs, el = document.documentElement) {
  for (const [k, attr] of Object.entries(ATTR)) {
    const v = prefs[k];
    if (!v || v === DEFAULT[k]) delete el.dataset[attr]; else el.dataset[attr] = v;
  }
}

export function save(prefs, storage = safeStorage()) {
  const clean = {};
  for (const k of Object.keys(OPTIONS)) if (OPTIONS[k].includes(prefs[k]) && prefs[k] !== DEFAULT[k]) clean[k] = prefs[k];
  try { Object.keys(clean).length ? storage?.setItem(KEY, JSON.stringify(clean)) : storage?.removeItem(KEY); } catch { /* storage blocked: keep in memory */ }
}

export function init(root = document) {
  const doc = root.ownerDocument ?? root;
  const ac = new AbortController();
  const {signal} = ac;
  const current = load();
  apply(current, doc.documentElement);
  for (const control of root.querySelectorAll('[data-ui-pref]')) {
    const key = control.dataset.uiPref;
    if (!(key in OPTIONS)) continue;
    if (control.tagName === 'SELECT') control.value = current[key];
    else for (const r of control.querySelectorAll('input[type="radio"]')) r.checked = r.value === current[key];
    control.addEventListener('change', event => {
      const value = event.target.value;
      if (!OPTIONS[key].includes(value)) return;
      current[key] = value;
      apply(current, doc.documentElement);
      save(current);
      doc.dispatchEvent(new CustomEvent('ui:prefs-change', {detail: {...current}}));
    }, {signal});
  }
  return function destroy() { ac.abort(); };
}

/** Reset everything to defaults and forget the stored choice. */
export function reset(doc = document) {
  apply(DEFAULT, doc.documentElement);
  save(DEFAULT);
}

function safeStorage() { try { return globalThis.localStorage; } catch { return null; } }
