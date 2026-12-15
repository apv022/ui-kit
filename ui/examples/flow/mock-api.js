// Prototype transport for the example flow. In-memory data that resets on reload, with a network
// simulator so every loading, failure, offline and conflict path can be exercised. Not part of the kit.

const LATENCY = {normal: 450, slow: 3000};
let mode = 'normal';           // normal | slow | offline
let failNext = false;
let conflictNext = false;

const today = new Date();
const iso = offset => { const d = new Date(today); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };

let seq = 7;
let tasks = [
  {id: '1', title: 'Renew passport photos', notes: 'Bring the old passport.', due: iso(2), list: 'Errands', done: false, version: 1},
  {id: '2', title: 'Move Forgejo repos to Ritbox', notes: 'Start with ui-kit, then sol-notes.', due: '', list: 'Sol', done: false, version: 1},
  {id: '3', title: 'Back up APK signing keys', notes: 'Two copies, one offline.', due: iso(1), list: 'Sol', done: false, version: 1},
  {id: '4', title: 'Engineering science final review', notes: '', due: iso(1), list: 'School', done: false, version: 1},
  {id: '5', title: 'Investigate why the Sol beta.6 SDK reconnect loop never backs off when the Tor circuit drops mid-handshake', notes: '', due: iso(18), list: 'Sol', done: false, version: 1},
  {id: '6', title: 'Return library books', notes: '', due: iso(-1), list: 'Errands', done: true, version: 1},
];
let trash = [];

export class NetworkError extends Error { constructor(kind) { super(kind); this.kind = kind; } }
export class ConflictError extends Error { constructor(current) { super('conflict'); this.current = current; } }
export class ValidationError extends Error { constructor(fieldErrors) { super('invalid'); this.fieldErrors = fieldErrors; } }

export function setMode(next) { mode = next; }
export function getMode() { return mode; }
export function failNextRequest() { failNext = true; }
export function conflictNextSave() { conflictNext = true; }
export const lists = ['Errands', 'Sol', 'School'];

const clone = value => structuredClone(value);

function request(work) {
  return new Promise((resolve, reject) => {
    if (mode === 'offline') { setTimeout(() => reject(new NetworkError('offline')), 150); return; }
    setTimeout(() => {
      if (failNext) { failNext = false; reject(new NetworkError('timeout')); return; }
      try { resolve(clone(work())); } catch (error) { reject(error); }
    }, LATENCY[mode] ?? LATENCY.normal);
  });
}

function find(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) throw Object.assign(new Error('not found'), {status: 404});
  return task;
}

function check(data, id) {
  const errors = {};
  const title = String(data.title ?? '').trim();
  if (!title) errors.title = 'Enter a task title';
  else if (title.length > 120) errors.title = 'Task title must be 120 characters or fewer';
  else if (tasks.some(t => t.id !== id && t.list === data.list && t.title.toLowerCase() === title.toLowerCase())) errors.title = `A task called "${title}" is already in ${data.list}`;
  if (data.due && !/^\d{4}-\d{2}-\d{2}$/.test(data.due)) errors.due = 'Enter a real date';
  if (!lists.includes(data.list)) errors.list = 'Select a list';
  if (Object.keys(errors).length) throw new ValidationError(errors);
  return {title, notes: String(data.notes ?? ''), due: data.due || '', list: data.list, done: Boolean(data.done)};
}

export const api = {
  list: () => request(() => tasks),
  get: id => request(() => find(id)),
  create: data => request(() => {
    const task = {id: String(seq++), ...check(data), version: 1};
    tasks.unshift(task);
    return task;
  }),
  update: (id, data, version, {force = false} = {}) => request(() => {
    const task = find(id);
    if (conflictNext) {
      conflictNext = false;
      task.title = `${task.title} (edited on phone)`;
      task.due = iso(5);
      task.version += 1;
    }
    if (!force && task.version !== version) throw new ConflictError(clone(task));
    Object.assign(task, check(data, id), {version: task.version + 1});
    return task;
  }),
  setDone: (ids, done) => request(() => ids.map(id => { const t = find(id); t.done = done; t.version += 1; return t; })),
  remove: ids => request(() => {
    const removed = tasks.filter(t => ids.includes(t.id));
    tasks = tasks.filter(t => !ids.includes(t.id));
    trash.push(...removed);
    return removed.map(t => t.id);
  }),
  restore: ids => request(() => {
    const back = trash.filter(t => ids.includes(t.id));
    trash = trash.filter(t => !ids.includes(t.id));
    tasks.push(...back);
    return back;
  }),
};
