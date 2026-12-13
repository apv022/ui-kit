export function mountUI(root = document) {
  const doc = root.ownerDocument ?? root;
  const controller = new AbortController();
  const {signal} = controller;
  let active;
  const items = panel => Array.from(panel.querySelectorAll('[role="menuitem"]'))
    .filter(item => !item.disabled && item.getAttribute('aria-disabled') !== 'true' && !item.hidden);
  const close = (restore = false) => {
    if (!active) return;
    const {panel, trigger} = active;
    active = null;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restore && trigger.isConnected) trigger.focus();
  };
  const open = (trigger, last = false) => {
    const panel = doc.getElementById(trigger.dataset.menu);
    if (!panel || !root.contains(panel)) return;
    close();
    const options = items(panel);
    if (!options.length) return;
    active = {panel, trigger};
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    options[last ? options.length - 1 : 0].focus();
  };
  for (const trigger of root.querySelectorAll('[data-menu]')) {
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-controls', trigger.dataset.menu);
    trigger.setAttribute('aria-expanded', 'false');
  }
  root.addEventListener('click', event => {
    const trigger = event.target.closest('[data-menu]');
    const dialogButton = event.target.closest('[data-dialog]');
    const item = event.target.closest('[role="menuitem"]');
    if (trigger) {
      if (active?.trigger === trigger) close(true);
      else open(trigger);
      return;
    }
    if (dialogButton) {
      const opener = active?.trigger ?? dialogButton;
      close();
      const dialog = doc.getElementById(dialogButton.dataset.dialog);
      if (dialog?.tagName === 'DIALOG' && root.contains(dialog) && !dialog.open) {
        dialog.showModal();
        dialog.addEventListener('close', () => {
          if (opener.isConnected) opener.focus();
        }, {once:true, signal});
      }
      return;
    }
    if (item && active?.panel.contains(item)) {
      if (item.getAttribute('aria-disabled') === 'true') {
        event.preventDefault();
        return;
      }
      close(true);
    } else if (active && !active.panel.contains(event.target)) close();
  }, {signal});
  root.addEventListener('focusin', event => {
    if (active && !active.panel.contains(event.target) && event.target !== active.trigger) close();
  }, {signal});
  root.addEventListener('keydown', event => {
    const trigger = event.target.closest('[data-menu]');
    if (trigger && ['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      open(trigger, event.key === 'ArrowUp');
      return;
    }
    if (!active) return;
    if (event.key === 'Escape') {event.preventDefault();close(true);return;}
    if (!active.panel.contains(event.target)) return;
    if (event.key === 'Tab') {const trigger = active.trigger;close();trigger.focus();return;}
    const options = items(active.panel);
    const index = options.indexOf(doc.activeElement);
    const next = {Home:0, End:options.length-1, ArrowDown:(index+1)%options.length,
      ArrowUp:(index-1+options.length)%options.length}[event.key];
    if (typeof next === 'number') {event.preventDefault();options[next]?.focus();}
  }, {signal});
  return () => {close();controller.abort();};
}
