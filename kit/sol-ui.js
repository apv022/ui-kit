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
    panel.classList.remove('above','start');
    const rect = panel.getBoundingClientRect();
    const anchor = trigger.getBoundingClientRect();
    const win = doc.defaultView;
    panel.classList.toggle('above', rect.bottom > win.innerHeight && anchor.top > win.innerHeight - anchor.bottom);
    panel.classList.toggle('start', win.getComputedStyle(panel).direction === 'rtl'
      ? rect.right > win.innerWidth : rect.left < 0);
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
    if (item?.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      return;
    }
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
  const unmount = () => {close();controller.abort();};
  // A native host can consume Back only when a transient surface was open.
  unmount.dismiss = () => {
    if (active) {close(true);return true;}
    const dialog = root.querySelector('dialog.ui-dialog[open]:not([data-panel-sheet])');
    if (!dialog) return false;
    dialog.close();
    return true;
  };
  return unmount;
}

// Keep the live region mounted, including when clearing a state.
export function setState(region, kind, message = '') {
  region.dataset.state = kind;
  region.classList.toggle('ui-sr', !kind);
  region.textContent = message;
}

export function updateSelection(toolbar, count) {
  toolbar.querySelector('[role="status"]').textContent = count + ' selected';
  for (const button of toolbar.querySelectorAll('[data-needs-selection]')) {
    button.disabled = !count;
  }
}

// Move one detail view between an inline aside and a native modal sheet.
// With a dock, open(trigger, {dock:true}) keeps narrow screens non-modal:
// the view sits in the dock above a composer that stays usable.
export function adaptivePanel(aside, sheet, content, {dock} = {}) {
  const doc = aside.ownerDocument;
  const wide = doc.defaultView.matchMedia('(min-width:64rem)');
  let opener;
  let docked = false;
  const closeButton = content.querySelector('[data-close-panel]');
  function present(initial) {
    const active = content.contains(doc.activeElement) ? doc.activeElement : null;
    if (wide.matches) {
      if (sheet.open) sheet.close();
      if (dock) dock.hidden = true;
      aside.hidden = false;
      aside.append(content);
    } else if (docked && dock) {
      if (sheet.open) sheet.close();
      aside.hidden = true;
      dock.hidden = false;
      dock.append(content);
    } else {
      aside.hidden = true;
      if (dock) dock.hidden = true;
      sheet.append(content);
      if (!sheet.open) sheet.showModal();
    }
    if (initial) closeButton?.focus();
    else active?.focus();
  }
  function close(restore = true) {
    if (!opener) return false;
    const target = opener;
    // Leave focus alone when it already moved on, e.g. into a composer.
    const owned = content.contains(doc.activeElement) || doc.activeElement === doc.body;
    // Blur first so chrome hidden around a focused dock is back before focus returns.
    if (content.contains(doc.activeElement)) doc.activeElement.blur();
    opener = null;
    docked = false;
    aside.hidden = true;
    if (dock) dock.hidden = true;
    if (sheet.open) sheet.close();
    if (restore && owned && target.isConnected) target.focus();
    return true;
  }
  const resize = () => {if (opener) present(false);};
  const escape = event => {
    if (opener && event.key === 'Escape' && !event.defaultPrevented &&
        !doc.querySelector('dialog[open]:not([data-panel-sheet])')) {
      event.preventDefault();
      close();
    }
  };
  const dismiss = () => close();
  const cancel = event => {event.preventDefault();close();};
  closeButton.addEventListener('click',dismiss);
  sheet.addEventListener('cancel',cancel);
  wide.addEventListener('change',resize);
  doc.addEventListener('keydown',escape);
  return {
    open(trigger, options = {}) {
      opener = trigger;
      docked = !!options.dock;
      present(true);
    },
    close,
    destroy() {
      close(false);
      closeButton.removeEventListener('click',dismiss);
      sheet.removeEventListener('cancel',cancel);
      wide.removeEventListener('change',resize);
      doc.removeEventListener('keydown',escape);
    }
  };
}
