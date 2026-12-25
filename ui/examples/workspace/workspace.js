import {icon} from '../../js/icon.js';
import {init} from '../../js/menu.js';
import {bindChoice} from '../../js/choice.js';
import {load, save, apply} from '../../js/prefs.js';
import {resolvePins, groupPermissions} from '../../js/inventory.js';

const apps = [
  {id:'calendar', name:'Calendar', glyph:'calendar', action:'New event'},
  {id:'files', name:'Files', glyph:'folder', action:'Upload file'},
  {id:'tasks', name:'Tasks', glyph:'tasks', action:'New task'},
  {id:'studio', name:'Community recording studio', glyph:'music', action:'Start recording'},
];
const grants = [
  {appId:'studio', capability:'Microphone', scope:'While using the app'},
  {appId:'studio', capability:'Microphone', scope:'While using the app'},
  {appId:'studio', capability:'Files', scope:'Recordings folder'},
];
const connections = new Map([
  ['primary', ['sync.community-workspace.example.org','Connected','success']],
  ['backup', ['backup.example.org','Offline','offline']],
  ['local', ['Local network','Connecting','sync']],
]);
const groups = [
  ['appearance','Appearance','Theme and text size','palette'],
  ['permissions','Permissions','Access by app','lock'],
  ['connections','Connections','Servers and network status','cast'],
];
const key = 'ui-workspace-demo-pins';
let pins = [];
try { pins = resolvePins(JSON.parse(localStorage.getItem(key)), apps); } catch { /* session only */ }
const view = document.querySelector('#view');
const status = document.querySelector('[role=status]');
const dialog = document.querySelector('dialog');
const nav = document.querySelectorAll('.ui-launcher a');
nav.forEach(a => a.prepend(icon(a.hash === '#apps' ? 'grid' : a.hash.slice(1))));
let unmount, pending;

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}
function emblem(glyph) {
  const mark = el('span', 'ui-directory-icon');
  mark.dataset.glyph = glyph;
  mark.append(icon(glyph));
  return mark;
}
function row(tag, name, description, glyph) {
  const item = el(tag, 'ui-setting');
  const text = el('span', 'ui-setting-text');
  text.append(el('span', 'ui-setting-title', name));
  if (description) text.append(el('span', 'ui-setting-desc', description));
  if (glyph) item.append(emblem(glyph));
  item.append(text);
  return item;
}
function section(name) {
  const section = el('section', 'ui-settings');
  const list = el('div', 'ui-settings-group');
  section.append(el('h2', 'ui-settings-title', name), list);
  view.append(section);
  return list;
}
function actions(item, id, name, commands) {
  const trigger = el('button', 'ui-button ui-icon-button');
  trigger.dataset.variant = 'quiet';
  trigger.dataset.uiAlign = 'end';
  trigger.dataset.uiMenu = 'actions-' + id;
  trigger.setAttribute('aria-label', 'Actions for ' + name);
  trigger.append(icon('more'));
  const menu = el('div', 'ui-menu');
  menu.id = trigger.dataset.uiMenu;
  menu.popover = 'auto';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', name);
  for (const [label, , glyph] of commands) {
    const action = el('button', '', label);
    action.setAttribute('role', 'menuitem');
    action.prepend(icon(glyph));
    menu.append(action);
  }
  menu.addEventListener('ui:select', ({detail}) => {
    commands.find(([label]) => label === detail.value)[1](trigger);
  });
  item.append(trigger, menu);
}
function appList(home) {
  const list = section(home ? 'Pinned actions' : 'Installed apps');
  if (home && !pins.length) {
    const link = row('a', 'Choose actions', 'Open an app’s actions menu and select Pin to Home.', 'plus');
    link.href = '#apps';
    list.append(link);
  }
  for (const app of home ? pins : apps) {
    const pinned = pins.includes(app);
    const item = el('div', 'ui-setting');
    const run = () => { status.textContent = 'Demo · ' + app.name + ' / ' + app.action; };
    const launch = el('button', 'ui-button ui-directory-launch');
    launch.dataset.variant = 'quiet';
    launch.onclick = home ? run : () => { status.textContent = 'Demo · Open ' + app.name; };
    const text = el('span', 'ui-setting-text');
    text.append(el('span', 'ui-setting-title', home ? app.action : app.name));
    if (home || pinned) {
      const note = el('span', 'ui-setting-desc', home ? app.name : 'Pinned to Home');
      if (!home) note.prepend(icon('pin'));
      text.append(note);
    }
    launch.append(emblem(app.glyph), text);
    item.append(launch);
    const toggle = () => {
      pins = pinned ? pins.filter(p => p !== app) : [...pins, app];
      let message = app.action + (pinned ? ' unpinned' : ' pinned to Home');
      try { localStorage.setItem(key, JSON.stringify(pins.map(p => p.id))); }
      catch { message += ' for this session only'; }
      render();
      (view.querySelector('[data-ui-menu="actions-' + app.id + '"]') || view.querySelector('a,button'))?.focus();
      status.textContent = message;
    };
    actions(item, app.id, app.name, [
      [app.action, run, app.id === 'files' ? 'upload' : 'plus'],
      [pinned ? 'Unpin from Home' : 'Pin to Home', toggle, pinned ? 'minus' : 'pin'],
      ['Settings', () => { location.hash = 'settings'; }, 'settings'],
    ]);
    list.append(item);
  }
}
function network() {
  const list = section('Servers');
  if (!connections.size) list.append(el('p', 'ui-setting', 'No connections'));
  for (const [id, [name, state, glyph]] of connections) {
    const item = row('div', name, state);
    const description = item.querySelector('.ui-setting-desc');
    description.dataset.state = glyph;
    description.prepend(icon(glyph));
    actions(item, id, name, [
      ['Details', () => { status.textContent = name + ' · ' + state; }, 'info'],
      ['Remove…', trigger => {
        pending = {id, name, trigger};
        dialog.querySelector('#impact').textContent = 'Stop syncing with ' + name + ' in this demo. Local files will stay on this device.';
        dialog.returnValue = '';
        dialog.showModal();
        const body = dialog.querySelector('.ui-dialog-body');
        if (body.scrollHeight > body.clientHeight) {
          dialog.querySelector('#question').focus();
          body.scrollTop = 0;
        }
      }, 'trash'],
    ]);
    list.append(item);
  }
}
dialog.onclose = () => {
  const {id, name, trigger} = pending;
  if (dialog.returnValue !== 'remove') return trigger.focus();
  connections.delete(id);
  render();
  (view.querySelector('[data-ui-menu]') || view.querySelector('h1')).focus();
  status.textContent = 'Removed ' + name;
};
function appearance() {
  const list = section('Display');
  const prefs = load();
  if (prefs.theme === 'auto') prefs.theme = 'dark';
  for (const [field, title, values] of [
    ['theme','Theme',{dark:'Dark', light:'Light'}],
    ['text','Text size',{default:'Default',large:'Large',larger:'Extra large'}],
  ]) {
    const item = row('button', title);
    bindChoice(item, {value:prefs[field], options:Object.entries(values).map(([value,label]) => ({value,label})),
      onChange(value) { prefs[field] = value; apply(prefs); save(prefs); }});
    list.append(item);
  }
}
function permissions() {
  for (const {appId, permissions} of groupPermissions(grants)) {
    const list = section(apps.find(app => app.id === appId).name);
    for (const grant of permissions) {
      const item = row('label', grant.capability, grant.scope);
      const input = el('input', 'ui-switch');
      input.type = 'checkbox';
      input.setAttribute('role', 'switch');
      input.checked = grant.enabled ?? true;
      input.onchange = () => { grant.enabled = input.checked; };
      item.append(input);
      list.append(item);
    }
  }
}
function render() {
  unmount?.();
  view.replaceChildren();
  status.textContent = '';
  const route = location.hash.slice(1);
  const group = groups.find(([id]) => id === route);
  const current = group ? 'settings' : ['apps','settings'].includes(route) ? route : 'home';
  for (const a of nav) {
    if (a.hash === '#' + current) a.setAttribute('aria-current', group ? 'location' : 'page');
    else a.removeAttribute('aria-current');
  }
  if (group) {
    const back = el('a', 'ui-button', 'Settings');
    back.dataset.variant = 'quiet';
    back.href = '#settings';
    back.prepend(icon('arrow-start'));
    view.append(back);
  }
  const heading = el('h1', '', group?.[1] ?? {home:'Home',apps:'Apps',settings:'Settings'}[current]);
  heading.tabIndex = -1;
  view.append(heading);
  if (group) ({appearance,connections:network,permissions})[route]();
  else if (current === 'settings') {
    let list = section('Personalization');
    for (const [id, name, desc, glyph] of groups) {
      if (id === 'permissions') list = section('Access and sync');
      const link = row('a', name, desc, glyph);
      link.href = '#' + id;
      link.dataset.chevron = '';
      list.append(link);
    }
  } else appList(current === 'home');
  unmount = init(view);
}
document.querySelector('.ui-skip').onclick = event => {
  event.preventDefault();
  document.querySelector('main').focus();
};
window.addEventListener('hashchange', () => {
  render();
  view.querySelector('h1').focus();
});
render();
