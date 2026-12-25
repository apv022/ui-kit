// Minus, a number, plus. The number is an <output> or an <input>; data-min and data-max (or the input's own
// min and max) stop it at the ends.
//   <div class="ui-stepper" role="group" aria-label="How many are left" data-ui-stepper data-min="0">
//     <button class="ui-button ui-icon-button" data-variant="outline" data-size="sm" type="button" data-step="-1" aria-label="One fewer">…</button>
//     <output>6</output>
//     <button … data-step="1" aria-label="One more">…</button>
//   </div>
// Fires `ui:change` ({detail: {value, step}}) on the group. Where two people can change the same number, send
// the step ("one fewer") rather than the total, so neither change is lost.

export function init(root = document) {
  const ac = new AbortController();
  for (const group of root.querySelectorAll('[data-ui-stepper]')) {
    const field = group.querySelector('output, input');
    if (!field) continue;
    const num = (v, or) => (v === undefined || v === '' ? or : Number(v));
    const min = () => num(group.dataset.min ?? field.min, -Infinity), max = () => num(group.dataset.max ?? field.max, Infinity);
    const get = () => Number(field.value ?? field.textContent) || 0;
    // aria-disabled, not disabled: the button keeps keyboard focus when it reaches the end.
    const ends = () => { for (const b of group.querySelectorAll('[data-step]')) { const to = get() + Number(b.dataset.step); b.setAttribute('aria-disabled', String(to < min() || to > max())); } };
    const set = (value, step) => { field.value = String(value); ends(); group.dispatchEvent(new CustomEvent('ui:change', {bubbles: true, detail: {value, step}})); };
    group.addEventListener('click', e => {
      const b = e.target.closest('[data-step]');
      if (!b || b.getAttribute('aria-disabled') === 'true') return;
      const step = Number(b.dataset.step);
      set(get() + step, step);
    }, {signal: ac.signal});
    field.addEventListener('change', () => {
      const value = Math.min(max(), Math.max(min(), get()));
      if (field.matches('input')) set(value, 0);
    }, {signal: ac.signal});
    ends();
  }
  return function destroy() { ac.abort(); };
}
