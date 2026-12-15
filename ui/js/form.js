// Form validation with an error summary (GOV.UK mechanics) on top of native constraint validation.
//   <form class="ui-form" data-ui-validate [data-ui-async]> <div data-ui-error-summary hidden></div> … </form>
// Without JavaScript the browser's own validation still runs and the server stays the authority.
// Custom messages: data-ui-msg-value-missing, -type-mismatch, -too-short, -too-long, -pattern-mismatch,
// -range-underflow, -range-overflow, -step-mismatch, -bad-input on the control.
// Events: `ui:submit` (async forms; detail {formData, submitter}), `ui:invalid` (detail {errors}).
import {announce, prepare} from './live.js';
import {icon} from './icon.js';

const STATES = ['valueMissing', 'typeMismatch', 'tooShort', 'tooLong', 'patternMismatch', 'rangeUnderflow', 'rangeOverflow', 'stepMismatch', 'badInput', 'customError'];
const titles = new WeakMap();

export function init(root = document) {
  const doc = root.ownerDocument ?? root;
  const ac = new AbortController();
  const {signal} = ac;
  prepare(doc);
  const forms = [...root.querySelectorAll('form[data-ui-validate]')];
  for (const form of forms) {
    form.noValidate = true;
    form.addEventListener('submit', event => onSubmit(event, form), {signal});
    // Re-check a field once the user leaves it, but only if it already shows an error.
    form.addEventListener('change', event => {
      const control = event.target;
      if (control.getAttribute?.('aria-invalid') === 'true') {
        const message = messageFor(control);
        if (message) showFieldError(control, message); else clearFieldError(control);
      }
    }, {signal});
  }
  return function destroy() { ac.abort(); for (const form of forms) form.noValidate = false; };
}

function onSubmit(event, form) {
  if (form.dataset.uiPending === 'true') { event.preventDefault(); return; } // no duplicate submissions
  const errors = validate(form);
  if (errors.length) {
    event.preventDefault();
    showErrors(form, errors);
    form.dispatchEvent(new CustomEvent('ui:invalid', {bubbles: true, detail: {errors}}));
    return;
  }
  clearErrors(form);
  if (form.hasAttribute('data-ui-async')) {
    event.preventDefault();
    form.dispatchEvent(new CustomEvent('ui:submit', {bubbles: true, detail: {formData: new FormData(form, event.submitter ?? undefined), submitter: event.submitter}}));
  } else {
    setPending(form, true, event.submitter);
  }
}

/** Run constraint validation; returns [{control, message}] in document order. */
export function validate(form) {
  const errors = [];
  const seen = new Set();
  for (const control of form.elements) {
    if (!control.willValidate || seen.has(control.name && control.type === 'radio' ? control.name : control)) continue;
    if (control.type === 'radio') seen.add(control.name);
    const message = messageFor(control);
    if (message) errors.push({control: firstOfGroup(form, control), message});
  }
  return errors;
}

function messageFor(control) {
  if (control.checkValidity()) return '';
  const state = STATES.find(s => control.validity[s]);
  const attr = `uiMsg${state.charAt(0).toUpperCase()}${state.slice(1)}`;
  return control.dataset[attr] || control.validationMessage;
}

function firstOfGroup(form, control) {
  if (control.type !== 'radio' || !control.name) return control;
  return [...form.elements].find(el => el.name === control.name) ?? control;
}

/** Render inline errors and the summary. errors: [{control, message}] or {fieldName: message} from a server. */
export function showErrors(form, errors) {
  const doc = form.ownerDocument;
  const list = Array.isArray(errors) ? errors : Object.entries(errors).map(([name, message]) => ({control: form.elements.namedItem(name)?.length ? form.elements.namedItem(name)[0] : form.elements.namedItem(name), message})).filter(e => e.control);
  for (const control of form.querySelectorAll('[aria-invalid="true"]')) clearFieldError(control);
  for (const {control, message} of list) showFieldError(control, message);
  let summary = form.querySelector('[data-ui-error-summary]');
  if (!summary) {
    summary = doc.createElement('div');
    summary.setAttribute('data-ui-error-summary', '');
    form.prepend(summary);
  }
  summary.className = 'ui-error-summary';
  summary.tabIndex = -1;
  summary.setAttribute('role', 'region');
  summary.replaceChildren();
  const heading = doc.createElement('h2');
  heading.id = `${form.id || 'form'}-error-summary-title`;
  heading.textContent = form.dataset.uiSummaryTitle || 'There is a problem';
  summary.setAttribute('aria-labelledby', heading.id);
  const ul = doc.createElement('ul');
  for (const {control, message} of list) {
    const li = doc.createElement('li');
    const a = doc.createElement('a');
    a.href = `#${ensureId(control)}`;
    a.textContent = message;
    a.addEventListener('click', event => { event.preventDefault(); control.focus(); });
    li.append(a);
    ul.append(li);
  }
  summary.append(heading, ul);
  summary.hidden = false;
  if (!titles.has(doc)) titles.set(doc, doc.title);
  doc.title = `Error: ${titles.get(doc)}`;
  summary.focus();
  announce(`${heading.textContent}. ${list.length === 1 ? '1 error' : `${list.length} errors`}.`, {doc});
}

export function clearErrors(form) {
  const doc = form.ownerDocument;
  for (const control of form.querySelectorAll('[aria-invalid="true"]')) clearFieldError(control);
  const summary = form.querySelector('[data-ui-error-summary]');
  if (summary) { summary.hidden = true; summary.replaceChildren(); }
  if (titles.has(doc)) { doc.title = titles.get(doc); titles.delete(doc); }
}

function showFieldError(control, message) {
  const doc = control.ownerDocument;
  const field = control.closest('.ui-field, .ui-fieldset') ?? control.parentElement;
  const id = `${ensureId(control)}-error`;
  let error = doc.getElementById(id);
  if (!error) {
    error = doc.createElement('p');
    error.id = id;
    error.className = 'ui-field-error';
    const label = field.querySelector(':scope > .ui-label, :scope > legend');
    const hint = field.querySelector(':scope > .ui-hint');
    (hint ?? label)?.after(error) ?? field.prepend(error);
  }
  const prefix = doc.createElement('span');
  prefix.className = 'ui-visually-hidden';
  prefix.textContent = 'Error: ';
  error.replaceChildren(icon('error', doc), prefix, doc.createTextNode(message));
  const group = control.type === 'radio' || control.type === 'checkbox' ? [...field.querySelectorAll('input')] : [control];
  for (const c of group) {
    c.setAttribute('aria-invalid', 'true');
    const ids = new Set((c.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    ids.add(id);
    c.setAttribute('aria-describedby', [...ids].join(' '));
  }
}

function clearFieldError(control) {
  const doc = control.ownerDocument;
  const id = `${control.id}-error`;
  const field = control.closest('.ui-field, .ui-fieldset') ?? control.parentElement;
  const group = control.type === 'radio' || control.type === 'checkbox' ? [...field.querySelectorAll('input')] : [control];
  const owner = group.find(c => doc.getElementById(`${c.id}-error`)) ?? control;
  doc.getElementById(`${owner.id}-error`)?.remove();
  for (const c of group) {
    c.removeAttribute('aria-invalid');
    const ids = (c.getAttribute('aria-describedby') || '').split(/\s+/).filter(x => x && x !== id && x !== `${owner.id}-error`);
    if (ids.length) c.setAttribute('aria-describedby', ids.join(' ')); else c.removeAttribute('aria-describedby');
  }
}

/** Mark a form busy: blocks duplicate submits and shows the pending state on the submit button. */
export function setPending(form, pending, submitter) {
  const button = submitter ?? form.querySelector('[type="submit"], button:not([type])');
  if (pending) {
    form.dataset.uiPending = 'true';
    form.setAttribute('aria-busy', 'true');
    if (button) button.setAttribute('aria-busy', 'true');
  } else {
    delete form.dataset.uiPending;
    form.removeAttribute('aria-busy');
    for (const b of form.querySelectorAll('[aria-busy="true"]')) b.removeAttribute('aria-busy');
  }
}

let counter = 0;
function ensureId(el) { if (!el.id) el.id = `ui-field-${++counter}`; return el.id; }
