const KEY = 'playbook-accent';
const root = document.documentElement;
const inputs = [...document.querySelectorAll('#accents input')];
const status = document.getElementById('status');
function apply(name) {
  const known = inputs.some(input => input.value === name) && name !== 'indigo';
  if (known) root.dataset.uiAccent = name;
  else delete root.dataset.uiAccent;
  for (const input of inputs) input.checked = input.value === (known ? name : 'indigo');
}
function store(name) {
  try { if (name) localStorage.setItem(KEY, name); else localStorage.removeItem(KEY); } catch {}
}
try { apply(localStorage.getItem(KEY)); } catch {}
document.getElementById('accents').addEventListener('change', event => {
  apply(event.target.value);
  store(event.target.value);
  status.textContent = 'Accent: ' + event.target.value;
});
document.getElementById('reset').addEventListener('click', () => {
  apply(null);
  store(null);
  status.textContent = 'Accent reset';
});
const modes = ['system', 'light', 'dark'];
let mode = 0;
const theme = document.getElementById('theme');
theme.addEventListener('click', () => {
  mode = (mode + 1) % modes.length;
  root.dataset.uiTheme = modes[mode];
  theme.textContent = 'Theme: ' + modes[mode];
  theme.setAttribute('aria-label', theme.textContent);
});
