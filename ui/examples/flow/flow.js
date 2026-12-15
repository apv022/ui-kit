// Example flow: a Tasks app built only from kit components. Shows URL state, loading, empty,
// search, selection with bulk actions, list/detail, create, edit with validation, pending saves,
// failure with retry, offline, stale data, conflicts, undo and not-found.
import * as dialogs from '../../js/dialog.js';
import * as forms from '../../js/form.js';
import * as selection from '../../js/selection.js';
import * as menu from '../../js/menu.js';
import * as prefs from '../../js/prefs.js';
import {toast, init as initToasts} from '../../js/toast.js';
import {announce} from '../../js/live.js';
import {dismissTop} from '../../js/dismiss.js';
import {icon} from '../../js/icon.js';
import {api, lists, setMode, getMode, failNextRequest, conflictNextSave, NetworkError, ConflictError, ValidationError} from './mock-api.js';

const doc = document;
const $ = selector => doc.querySelector(selector);
for (const mod of [dialogs, forms, selection, menu, prefs]) mod.init(doc);
initToasts(doc);
globalThis.uiDismissTop = () => dismissTop(doc);

const FILTERS = ['open', 'done', 'all'];
const timeFmt = new Intl.DateTimeFormat(undefined, {hour: '2-digit', minute: '2-digit'});
const dateFmt = new Intl.DateTimeFormat(undefined, {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'});

const state = {
  tasks: null,        // last good copy from the server
  loadError: null,
  syncedAt: null,
  pending: new Set(), // ids with a request in flight
  dirty: false,       // the detail form has unsaved edits
};

const els = {
  listdetail: $('[data-listdetail]'),
  list: $('[data-list]'),
  count: $('[data-count]'),
  meta: $('[data-sync-meta]'),
  search: $('[data-search]'),
  q: $('#q'),
  filters: $('[data-filters]'),
  selection: $('[data-selection]'),
  detail: $('[data-detail]'),
  detailEmpty: $('[data-detail-empty]'),
  template: $('[data-detail-template]'),
  offline: $('[data-offline-banner]'),
  offlineText: $('[data-offline-text]'),
  chip: $('[data-net-chip]'),
  newDialog: $('#new-task'),
  newForm: $('[data-new-form]'),
};

for (const select of [$('#new-list')]) fillLists(select);

// ---------- URL state ----------
function readURL() {
  const p = new URLSearchParams(location.search);
  const filter = FILTERS.includes(p.get('filter')) ? p.get('filter') : 'open';
  return {q: (p.get('q') ?? '').trim(), filter, task: p.get('task') ?? ''};
}
function urlFor(next) {
  const s = {...readURL(), ...next};
  const p = new URLSearchParams();
  if (s.filter !== 'open') p.set('filter', s.filter);
  if (s.q) p.set('q', s.q);
  if (s.task) p.set('task', s.task);
  const query = p.toString();
  return query ? `?${query}` : location.pathname;
}
async function go(next, {replace = false, focus = null} = {}) {
  if (!(await confirmLeave())) return false;
  history[replace ? 'replaceState' : 'pushState'](null, '', urlFor(next));
  render({focus});
  return true;
}
addEventListener('popstate', async () => {
  if (state.dirty && !(await confirmLeave())) { history.pushState(null, '', urlFor({task: currentTaskId})); return; }
  els.q.value = readURL().q;
  render({focus: 'auto'});
});

async function confirmLeave() {
  if (!state.dirty) return true;
  const ok = await dialogs.confirm({title: 'Discard your changes?', body: 'Your edits to this task have not been saved.', confirmLabel: 'Discard changes', cancelLabel: 'Keep editing', tone: 'danger'});
  if (ok) state.dirty = false;
  return ok;
}
addEventListener('beforeunload', event => { if (state.dirty) event.preventDefault(); });

// ---------- Loading ----------
async function load({quiet = false} = {}) {
  if (!quiet && !state.tasks) els.list.setAttribute('aria-busy', 'true');
  try {
    state.tasks = await api.list();
    state.loadError = null;
    state.syncedAt = new Date();
    if (quiet) announce('Tasks updated');
  } catch (error) {
    state.loadError = error;
    if (quiet) toast(state.tasks ? `Couldn't refresh. Showing tasks from ${timeFmt.format(state.syncedAt)}.` : "Couldn't load tasks.", {tone: 'danger', action: {label: 'Retry', onAction: () => load({quiet: true})}});
  }
  render();
}

$('[data-refresh]').addEventListener('click', () => load({quiet: true}));

// ---------- Rendering ----------
let currentTaskId = '';

function visibleTasks({q, filter}) {
  const needle = q.toLocaleLowerCase();
  return (state.tasks ?? [])
    .filter(t => filter === 'all' || (filter === 'done') === t.done)
    .filter(t => !needle || `${t.title} ${t.notes} ${t.list}`.toLocaleLowerCase().includes(needle))
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '9999').localeCompare(b.due || '9999') || a.title.localeCompare(b.title));
}

function render({focus = null} = {}) {
  const url = readURL();
  els.q.value = doc.activeElement === els.q ? els.q.value : url.q;
  els.search.elements.filter.value = url.filter;
  for (const a of els.filters.querySelectorAll('a')) {
    a.href = urlFor({filter: a.dataset.filter, task: ''});
    if (a.dataset.filter === url.filter) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  renderNet();
  renderMeta();
  renderList(url);
  renderDetail(url, focus);
  doc.title = `${url.task && taskById(url.task) ? `${taskById(url.task).title} · ` : ''}Tasks · UI kit example`;
}

function renderNet() {
  const offline = getMode() === 'offline';
  els.offline.hidden = !offline;
  els.chip.hidden = !offline;
  if (offline && state.syncedAt) els.offlineText.textContent = `Showing tasks as of ${timeFmt.format(state.syncedAt)}. Changes can't be saved until the connection is back; your edits stay on this page.`;
}

function renderMeta() {
  if (!state.syncedAt) { els.meta.textContent = state.loadError ? '' : 'Loading tasks…'; return; }
  const stale = state.loadError || getMode() === 'offline';
  els.meta.textContent = `${stale ? 'Not up to date. Last updated' : 'Updated'} ${timeFmt.format(state.syncedAt)}`;
}

function renderList(url) {
  els.list.replaceChildren();
  els.list.removeAttribute('aria-busy');
  els.count.textContent = '';
  if (!state.tasks) {
    if (state.loadError) {
      const li = node('li');
      const alert = node('div', 'ui-alert');
      alert.dataset.tone = 'danger';
      alert.append(icon('error'), node('p', 'ui-alert-title', "Couldn't load your tasks"), node('p', '', describe(state.loadError)));
      const actions = node('div', 'ui-actions');
      const retry = button('Try again', () => { state.loadError = null; render(); load(); });
      actions.append(retry);
      alert.append(actions);
      li.append(alert);
      els.list.append(li);
    } else {
      els.list.setAttribute('aria-busy', 'true');
      for (let i = 0; i < 3; i++) { const li = node('li'); const row = node('div', 'ui-row'); const s = node('span', 'ui-skeleton'); s.dataset.shape = 'line'; row.append(s); li.append(row); els.list.append(li); }
    }
    selection.refresh(els.selection);
    return;
  }
  const items = visibleTasks(url);
  if (!items.length) {
    const li = node('li');
    const empty = node('div', 'ui-empty');
    if (url.q) {
      empty.append(node('h2', '', `No tasks match "${url.q}"`), node('p', '', 'Check the spelling or search all tasks.'));
      const clear = link('Clear search', urlFor({q: '', task: ''}));
      empty.append(clear);
    } else if (url.filter === 'done') {
      empty.append(node('h2', '', 'Nothing done yet'), node('p', '', 'Tasks you mark as done appear here.'));
    } else {
      empty.append(node('h2', '', 'No open tasks'), node('p', '', 'Add a task to get started.'));
    }
    li.append(empty);
    els.list.append(li);
  }
  for (const task of items) els.list.append(row(task, url));
  els.count.textContent = `${items.length} ${items.length === 1 ? 'task' : 'tasks'}`;
  selection.refresh(els.selection);
}

function row(task, url) {
  const li = node('li');
  li.dataset.id = task.id;
  if (state.pending.has(task.id)) li.dataset.state = 'pending';
  const r = node('div', 'ui-row');
  const select = node('label', 'ui-row-select');
  const box = node('input');
  box.type = 'checkbox';
  box.value = task.id;
  box.dataset.uiSelectItem = '';
  box.setAttribute('aria-label', `Select: ${task.title}`);
  select.append(box);
  const a = link('', urlFor({task: task.id}), 'ui-row-link');
  a.dataset.task = task.id;
  if (url.task === task.id) a.setAttribute('aria-current', 'page');
  const main = node('span', 'ui-row-main');
  const title = node('span', 'ui-row-title', task.title);
  const meta = node('span', 'ui-row-meta', [task.list, dueText(task)].filter(Boolean).join(' · '));
  main.append(title, meta);
  a.append(main);
  const end = node('span', 'ui-row-end');
  if (state.pending.has(task.id)) end.append(status('Saving', 'pending'));
  else if (task.done) end.append(status('Done', 'success'));
  else if (task.due && task.due < todayISO()) end.append(badge('Overdue', 'danger'));
  r.append(select, a, end);
  li.append(r);
  return li;
}

let detailFor = null;
function renderDetail(url, focus) {
  els.listdetail.dataset.uiView = url.task ? 'detail' : 'list';
  if (!url.task) {
    currentTaskId = '';
    detailFor = null;
    els.detail.replaceChildren(els.detailEmpty);
    els.detailEmpty.hidden = false;
    if (focus === 'auto' || focus === 'list') focusRow(lastTask);
    return;
  }
  if (!state.tasks) return; // still loading; render again when it arrives
  const task = taskById(url.task);
  if (!task) {
    currentTaskId = '';
    detailFor = null;
    const box = node('div', 'ui-empty');
    const h = node('h2', '', "This task isn't here");
    h.tabIndex = -1;
    box.append(h, node('p', '', 'It may have been deleted, or the link is wrong.'), link('Back to tasks', urlFor({task: ''})));
    els.detail.replaceChildren(box);
    if (focus) h.focus();
    return;
  }
  lastTask = task.id;
  if (detailFor !== task.id) {
    detailFor = task.id;
    currentTaskId = task.id;
    const fragment = els.template.content.cloneNode(true);
    els.detail.replaceChildren(fragment);
    const form = els.detail.querySelector('[data-edit-form]');
    fillLists(form.elements.list);
    fillForm(form, task);
    form.dataset.version = String(task.version);
    forms.init(els.detail);
    wireEdit(form);
    const back = els.detail.querySelector('[data-back]');
    back.href = urlFor({task: ''});
  }
  if (focus) els.detail.querySelector('[data-detail-heading]')?.focus();
}

let lastTask = '';
function focusRow(id) {
  const a = id && els.list.querySelector(`a[data-task="${CSS.escape(id)}"]`);
  (a || els.list.querySelector('a.ui-row-link') || $('#list-h'))?.focus?.();
}

// ---------- Navigation clicks ----------
doc.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const a = event.target.closest('a[href]');
  if (!a || a.target || a.origin !== location.origin || a.pathname !== location.pathname || a.closest('dialog')) return;
  event.preventDefault();
  const params = new URLSearchParams(a.search);
  const isRow = a.matches('[data-task]');
  go({q: params.get('q') ?? '', filter: params.get('filter') ?? 'open', task: params.get('task') ?? ''}, {focus: isRow ? 'detail' : a.matches('[data-back]') ? 'list' : null});
});

// Search: live filter while typing (replaces history), push on submit.
let searchTimer;
els.q.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    history.replaceState(null, '', urlFor({q: els.q.value.trim(), task: readURL().task}));
    render();
    announceCount();
  }, 250);
});
els.search.addEventListener('submit', event => {
  event.preventDefault();
  clearTimeout(searchTimer);
  go({q: els.q.value.trim()}).then(ok => ok && announceCount());
});
function announceCount() { announce(els.count.textContent || 'No tasks found'); }

// ---------- Bulk actions ----------
const selected = () => [...els.list.querySelectorAll('input[data-ui-select-item]:checked')].map(b => b.value);
function clearSelection() { for (const b of els.list.querySelectorAll('input[data-ui-select-item]:checked')) b.checked = false; selection.refresh(els.selection); }

$('[data-bulkbar], [data-ui-bulkbar]').addEventListener('click', async event => {
  const action = event.target.closest('[data-bulk]')?.dataset.bulk;
  if (!action) return;
  const ids = selected();
  if (!ids.length) return;
  if (action === 'delete') return bulkDelete(ids);
  await bulkDone(ids, action === 'done');
});

async function bulkDone(ids, done) {
  const before = new Map(ids.map(id => [id, taskById(id).done]));
  for (const id of ids) { taskById(id).done = done; state.pending.add(id); }
  clearSelection();
  render();
  const label = `${ids.length} ${ids.length === 1 ? 'task' : 'tasks'}`;
  try {
    await api.setDone(ids, done);
    for (const id of ids) state.pending.delete(id);
    render();
    toast(`${label} marked ${done ? 'done' : 'open'}`, {action: {label: 'Undo', onAction: () => bulkDone(ids, !done)}});
  } catch (error) {
    for (const id of ids) { state.pending.delete(id); const t = taskById(id); if (t) t.done = before.get(id); }
    render();
    toast(`Couldn't update ${label}. ${describe(error)}`, {tone: 'danger', action: {label: 'Retry', onAction: () => bulkDone(ids, done)}});
  }
}

async function bulkDelete(ids) {
  const label = ids.length === 1 ? `"${taskById(ids[0]).title}"` : `${ids.length} tasks`;
  const ok = await dialogs.confirm({title: `Delete ${label}?`, body: 'You can undo this for a short while.', confirmLabel: ids.length === 1 ? 'Delete task' : `Delete ${ids.length} tasks`, tone: 'danger'});
  if (!ok) return;
  await removeTasks(ids, label);
}

async function removeTasks(ids, label) {
  const snapshot = state.tasks.filter(t => ids.includes(t.id));
  state.tasks = state.tasks.filter(t => !ids.includes(t.id));
  clearSelection();
  if (ids.includes(readURL().task)) { state.dirty = false; history.replaceState(null, '', urlFor({task: ''})); }
  render({focus: 'list'});
  try {
    await api.remove(ids);
    toast(`Deleted ${label}`, {action: {label: 'Undo', onAction: () => restore(ids, snapshot, label)}});
  } catch (error) {
    state.tasks.push(...snapshot);
    render();
    toast(`Couldn't delete ${label}. ${describe(error)}`, {tone: 'danger', action: {label: 'Retry', onAction: () => removeTasks(ids, label)}});
  }
}

async function restore(ids, snapshot, label) {
  try {
    const back = await api.restore(ids);
    state.tasks.push(...back);
    render();
    announce(`Restored ${label}`);
  } catch (error) {
    toast(`Couldn't restore ${label}. ${describe(error)}`, {tone: 'danger', action: {label: 'Retry', onAction: () => restore(ids, snapshot, label)}});
  }
}

// ---------- Edit ----------
function wireEdit(form) {
  state.dirty = false;
  const saveState = form.querySelector('[data-save-state]');
  form.addEventListener('input', () => { state.dirty = true; saveState.textContent = 'Unsaved changes'; saveState.dataset.tone = 'warning'; });
  form.addEventListener('ui:submit', event => save(form, event.detail.submitter));
  form.querySelector('[data-delete]').addEventListener('click', () => {
    const id = currentTaskId;
    bulkDelete([id]);
  });
}

async function save(form, submitter, {force = false} = {}) {
  const id = currentTaskId;
  const data = formData(form);
  const alertBox = form.querySelector('[data-form-alert]');
  const saveState = form.querySelector('[data-save-state]');
  alertBox.replaceChildren();
  forms.setPending(form, true, submitter);
  state.pending.add(id);
  saveState.textContent = 'Saving';
  saveState.dataset.tone = 'pending';
  renderList(readURL());
  try {
    const task = await api.update(id, data, Number(form.dataset.version), {force});
    replaceTask(task);
    form.dataset.version = String(task.version);
    state.dirty = false;
    saveState.textContent = 'Saved';
    saveState.dataset.tone = 'success';
    announce('Changes saved');
  } catch (error) {
    saveState.textContent = 'Not saved';
    saveState.dataset.tone = 'danger';
    if (error instanceof ValidationError) {
      forms.showErrors(form, error.fieldErrors);
    } else if (error instanceof ConflictError) {
      alertBox.append(conflictAlert(form, error.current));
      alertBox.querySelector('[data-alert]').focus();
    } else {
      alertBox.append(failureAlert(`Couldn't save your changes`, `${describe(error)} Your changes are still here.`, () => save(form)));
      alertBox.querySelector('[data-alert]').focus();
    }
  } finally {
    forms.setPending(form, false);
    state.pending.delete(id);
    renderList(readURL());
  }
}

function conflictAlert(form, current) {
  const alert = node('div', 'ui-alert');
  alert.dataset.tone = 'warning';
  alert.dataset.alert = '';
  alert.tabIndex = -1;
  alert.setAttribute('role', 'alert');
  alert.append(icon('sync'), node('p', 'ui-alert-title', 'This task changed on another device'));
  alert.append(node('p', '', `Their version: "${current.title}"${current.due ? `, due ${dateFmt.format(new Date(current.due))}` : ''}. Choose which to keep.`));
  const actions = node('div', 'ui-actions');
  actions.append(
    button('Use their version', () => { replaceTask(current); fillForm(form, current); form.dataset.version = String(current.version); state.dirty = false; alert.remove(); announce('Showing their version'); form.querySelector('[data-detail-heading]').focus(); }),
    button('Keep mine', () => { alert.remove(); save(form, undefined, {force: true}); }),
  );
  alert.append(actions);
  return alert;
}

function failureAlert(title, body, retry) {
  const alert = node('div', 'ui-alert');
  alert.dataset.tone = 'danger';
  alert.dataset.alert = '';
  alert.tabIndex = -1;
  alert.setAttribute('role', 'alert');
  alert.append(icon('error'), node('p', 'ui-alert-title', title), node('p', '', body));
  const actions = node('div', 'ui-actions');
  actions.append(button('Try again', retry));
  alert.append(actions);
  return alert;
}

// ---------- Create ----------
els.newDialog.addEventListener('ui:dialog-open', () => {
  els.newForm.reset();
  forms.clearErrors(els.newForm);
  els.newForm.querySelector('[data-form-alert]').replaceChildren();
});
els.newForm.addEventListener('ui:submit', event => create(event.detail.submitter));

async function create(submitter) {
  const form = els.newForm;
  const alertBox = form.querySelector('[data-form-alert]');
  alertBox.replaceChildren();
  forms.setPending(form, true, submitter);
  try {
    const task = await api.create(formData(form));
    state.tasks.push(task);
    delete els.newDialog.dataset.uiDirty;
    els.newDialog.close('created');
    await go({task: task.id, filter: 'open', q: ''}, {focus: 'detail'});
    toast(`Added "${task.title}"`);
  } catch (error) {
    if (error instanceof ValidationError) forms.showErrors(form, error.fieldErrors);
    else {
      alertBox.append(failureAlert("Couldn't add the task", `${describe(error)} What you typed is still here.`, () => create()));
      alertBox.querySelector('[data-alert]').focus();
    }
  } finally {
    forms.setPending(form, false);
  }
}

// ---------- Network simulator ----------
const simState = $('[data-sim-state]');
for (const radio of doc.querySelectorAll('input[name="net"]')) {
  radio.addEventListener('change', () => {
    setMode(radio.value);
    simState.textContent = radio.value === 'offline' ? 'Offline: requests fail at once.' : radio.value === 'slow' ? 'Slow: each request takes 3 seconds.' : 'Normal network.';
    render();
    if (radio.value !== 'offline' && state.loadError) load({quiet: true});
  });
}
$('[data-sim="fail"]').addEventListener('click', () => { failNextRequest(); simState.textContent = 'The next request will fail.'; });
$('[data-sim="conflict"]').addEventListener('click', () => { conflictNextSave(); simState.textContent = 'The next save will meet a change from another device.'; });
addEventListener('offline', () => { setMode('offline'); syncNetRadios(); render(); });
addEventListener('online', () => { setMode('normal'); syncNetRadios(); load({quiet: true}); });
function syncNetRadios() { for (const r of doc.querySelectorAll('input[name="net"]')) r.checked = r.value === getMode(); }

// ---------- Helpers ----------
function taskById(id) { return state.tasks?.find(t => t.id === id); }
function replaceTask(task) { const i = state.tasks.findIndex(t => t.id === task.id); if (i >= 0) state.tasks[i] = task; else state.tasks.push(task); }
function todayISO() { return new Date().toISOString().slice(0, 10); }
function dueText(task) {
  if (!task.due) return '';
  const t = todayISO();
  if (task.due === t) return 'Due today';
  return `Due ${dateFmt.format(new Date(task.due))}`;
}
function describe(error) {
  if (error instanceof NetworkError) return error.kind === 'offline' ? "You're offline." : "The server didn't answer in time.";
  return 'Something went wrong on the server.';
}
function formData(form) {
  const fd = new FormData(form);
  return {title: fd.get('title') ?? '', due: fd.get('due') ?? '', list: fd.get('list') ?? '', notes: fd.get('notes') ?? '', done: fd.get('done') === 'on'};
}
function fillForm(form, task) {
  form.elements.title.value = task.title;
  form.elements.due.value = task.due;
  form.elements.list.value = task.list;
  form.elements.notes.value = task.notes;
  form.elements.done.checked = task.done;
  forms.clearErrors(form);
}
function fillLists(select) {
  select.replaceChildren(...lists.map(name => { const o = node('option', '', name); o.value = name; return o; }));
}
function node(tag, className = '', text) {
  const el = doc.createElement(tag);
  if (className) el.className = className;
  if (text != null && text !== '') el.textContent = text;
  return el;
}
function link(text, href, className = '') { const a = node('a', className, text); a.href = href; return a; }
function button(text, onClick) { const b = node('button', 'ui-button', text); b.type = 'button'; b.addEventListener('click', onClick); return b; }
function status(text, tone) { const s = node('span', 'ui-status', text); s.dataset.tone = tone; return s; }
function badge(text, tone) { const s = node('span', 'ui-badge', text); s.dataset.tone = tone; return s; }

render();
load();
