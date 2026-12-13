import {mountUI,setState,updateSelection,adaptivePanel} from '../kit/sol-ui.js';
const ui = mountUI();
const byId = id => document.getElementById(id);
const views = {
  raygent:{
    title:'Raygent',create:'New chat',
    code:[{text:'What would you like to build?',meta:'Raygent'}],
    rows:[
      {text:'Plan a quiet weekend on the coast.',meta:'You'},
      {text:'Try the morning ferry to Bowen Island. Walk the forest trail to Killarney Lake, then head back to the cove for lunch.',meta:'Raygent'},
      {text:'What should I bring?',meta:'You'},
      {text:'Pack light, but bring a rain shell. I put a short packing list in Notes.',meta:'Raygent'}
    ]
  },
  tasks:{
    title:'Tasks',create:'New task',
    rows:[
      {text:'Book the morning ferry',meta:'Today',group:'Weekend trip'},
      {text:'Pick up trail snacks',meta:'Today',group:'Errands'},
      {text:'Send the route to Sam',meta:'Tomorrow',group:'Weekend trip'},
      {text:'Return library books',meta:'Tomorrow',group:'Personal'},
      {text:'Charge the camera',meta:'Friday',group:'Weekend trip'}
    ]
  },
  files:{title:'Files',create:'New folder',rows:['Design references','Release notes','Sol screenshots'].map(text=>({text}))},
  calendar:{title:'Calendar',create:'New event',rows:['09:00 · Design review','11:30 · Sol QA','15:00 · Release planning'].map(text=>({text}))}
};
let current = 'raygent';
const dialog = byId('new');
const status = text => {byId('status').textContent=text;};
const panel = adaptivePanel(byId('detail'),byId('sheet'),byId('detail-body'),{dock:byId('dock')});
function openDetails(trigger,row) {
  byId('artifact').hidden=!!row;
  byId('task-detail').hidden=!row;
  byId('detail-title').textContent=row?'Task details':'Notes';
  if (row) {
    byId('task-title').textContent=row.text;
    byId('task-meta').textContent=[row.meta,row.group].filter(Boolean).join(' · ');
    byId('task-notes').value=row.note ?? '';
    byId('save-note').onclick=()=>{
      row.note=byId('task-notes').value;
      panel.close();
      status('Note saved locally');
    };
  }
  // Artifacts stay beside the composer; task details use the modal sheet.
  panel.open(trigger,{dock:!row});
}
byId('modes').querySelector('[data-panel]').onclick=event=>openDetails(event.currentTarget);

// The host decides whether to route Back here. No bridge or history writes.
export function dismissTransient() {
  if (ui.dismiss() || panel.close()) return true;
  if (!selecting) return false;
  finishSelection();
  return true;
}
const selected = new Set();
let selecting = false;
let filter = 'All';
let mode = 'chat';
let preview = '';
const drafts = {chat:'',coder:''};
const field = byId('composer').elements.message;
const entries = byId('entries');
const selection = byId('selection');
const filters = [...document.querySelectorAll('[data-filter]')];
const messages = {
  empty:'Nothing here yet.',
  loading:'Loading demo items…',
  error:'Could not load demo items.',
  offline:'Offline · Changes stay in this tab.'
};
function filtered() {
  return views.tasks.rows.filter(row => filter==='All' || !!row.done === (filter==='Done'));
}
function taskStatus() {
  const rows = views.tasks.rows;
  byId('summary').textContent = rows.filter(row=>row.done).length+' of '+rows.length+' complete · Demo data';
  byId('progress').max=rows.length || 1;
  byId('progress').value=rows.filter(row=>row.done).length;
  updateSelection(selection,selected.size);
}
function taskRow(li,row) {
  li.className='ui-task';
  const label=document.createElement('label');
  label.className='ui-check';
  const input=document.createElement('input');
  input.type='checkbox';
  input.checked=selecting ? selected.has(row) : !!row.done;
  input.setAttribute('aria-label',(selecting?'Select ':'Completed: ')+row.text);
  li.toggleAttribute('data-selected',selecting && input.checked);
  li.toggleAttribute('data-done',!!row.done);
  const text=document.createElement(selecting?'span':'button');
  text.className='ui-list-item';
  const title=document.createElement('span');
  title.textContent=row.text;
  const detail=document.createElement('small');
  detail.textContent=[row.meta,row.group].filter(Boolean).join('  ·  ');
  input.addEventListener('change',()=>{
    if (selecting) {
      if (input.checked) selected.add(row);
      else selected.delete(row);
      li.toggleAttribute('data-selected',input.checked);
    } else {
      row.done=input.checked;
      li.toggleAttribute('data-done',row.done);
      status(row.done?'Task completed':'Task reopened');
      if (filter!=='All') {
        const next=li.nextElementSibling ?? li.previousElementSibling;
        panel.close(false);
        li.remove();
        byId('select').disabled=!filtered().length;
        (next?.querySelector('input') ?? document.querySelector('[data-filter][aria-pressed=true]')).focus();
        showState(filtered());
      }
    }
    taskStatus();
  });
  text.append(title,detail);
  label.append(input);
  if (selecting) {
    label.append(text);
    li.append(label);
  } else {
    text.onclick=()=>openDetails(text,row);
    li.append(label,text);
  }
}
function showState(rows) {
  const kind=preview || (!rows.length?'empty':!navigator.onLine?'offline':'');
  setState(byId('state'),kind,messages[kind]);
  entries.hidden=!!kind && kind!=='offline';
  byId('reset').hidden=!preview;
  byId('reset').textContent=preview==='error'?'Retry':'End preview';

}
function render(keepPanel = false) {
  if (!keepPanel) panel.close(false);
  const view=views[current];
  const chat=current==='raygent', tasks=current==='tasks';
  const rows=tasks?filtered():chat && mode==='coder'?view.code:view.rows;
  byId('title').textContent=view.title;
  byId('create').textContent=byId('new-title').textContent=view.create;
  byId('composer').hidden=byId('modes').hidden=!chat;
  byId('screen').classList.toggle('conversation',chat);

  byId('progress').hidden=!tasks;
  byId('filters').hidden=!tasks || selecting;
  selection.hidden=!selecting;
  byId('select').disabled=!rows.length || !!preview;
  for (const btn of filters) btn.setAttribute('aria-pressed',btn.dataset.filter===filter);
  for (const id of ['chat','coder']) byId(id).setAttribute('aria-pressed',mode===id);
  byId('summary').textContent=chat?'Local demo · No model connected':'Demo data only';
  if (tasks) taskStatus();
  showState(rows);
  entries.replaceChildren(...rows.map(row=>{
    const li=document.createElement('li');
    if (tasks) taskRow(li,row);
    else if (chat) {
      const message=document.createElement('article');
      message.className='ui-message';
      message.classList.toggle('mine',row.meta==='You');
      const author=document.createElement('strong');
      author.textContent=row.meta;
      const body=document.createElement('p');
      body.textContent=row.text;
      message.append(author,body);
      li.append(message);
    } else li.textContent=row.text;
    return li;
  }));
  if (chat && rows[rows.length-1]?.meta==='You') entries.scrollTop=entries.scrollHeight;
  else entries.scrollTop=0;
  for (const btn of document.querySelectorAll('[data-view]')) {
    if (btn.dataset.view===current) btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  }
}
function clearSelection() {
  selected.clear();
  selecting=false;
}
for (const btn of document.querySelectorAll('[data-view]')) btn.onclick=()=>{
  clearSelection();
  current=btn.dataset.view;
  preview='';
  render();
  status(views[current].title);
};
for (const btn of filters) btn.onclick=()=>{
  filter=btn.dataset.filter;
  render();
  status(filtered().length+' tasks');
};
byId('select').onclick=()=>{
  selecting=true;
  render();
  entries.querySelector('input').focus();
};
function finishSelection(action) {
  if (action) {
    for (const row of selected) row.done=action==='complete';
    status(selected.size+' tasks '+(action==='complete'?'completed':'reopened'));
  }
  clearSelection();
  render();
  (byId('select').disabled?document.querySelector('[data-filter][aria-pressed=true]'):byId('select')).focus();
}
byId('cancel').onclick=()=>finishSelection();
for (const action of ['complete','reopen']) byId(action).onclick=()=>finishSelection(action);
document.addEventListener('keydown',event=>{
  if (event.key==='Escape' && selecting && !event.defaultPrevented && !dialog.open) finishSelection();
});
for (const id of ['chat','coder']) byId(id).onclick=()=>{
  drafts[mode]=field.value;
  mode=id;
  field.value=drafts[mode];
  field.placeholder=id==='coder'?'Describe a change…':'Message Raygent…';
  render();
};
for (const btn of document.querySelectorAll('[data-preview]')) btn.onclick=()=>{
  clearSelection();
  preview=btn.dataset.preview;
  render();
};
byId('reset').onclick=()=>{
  preview='';
  render();
  document.querySelector('[data-menu]').focus();
};
for (const event of ['online','offline']) window.addEventListener(event,()=>showState(current==='tasks'?filtered():views[current].rows));
field.onkeydown=event=>{
  if (event.key==='Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    byId('composer').requestSubmit();
  }
};
byId('refresh').addEventListener('click',()=>{
  preview='';
  render();
  status('Demo list refreshed');
});
byId('composer').addEventListener('submit',event=>{
  event.preventDefault();
  const field=event.currentTarget.elements.message;
  const text=field.value.trim();
  if(!text) return;
  preview='';
  views.raygent[mode==='chat'?'rows':'code'].push({text,meta:'You'});
  field.value='';
  render(true);field.focus();status('Message added locally');
});
dialog.addEventListener('close', () => {
  const input=dialog.querySelector('input');
  const name=input.value.trim();
  if (dialog.returnValue==='save' && name) {
    if (current==='raygent') {
      field.value='';
      views.raygent[mode==='chat'?'rows':'code']=[{text:'Start a draft in '+name+'.',meta:'Raygent'}];
    } else {
      const row={text:name};
      if (current==='tasks') row.meta='Inbox';
      views[current].rows.push(row);
    }
    clearSelection();
    preview='';
    filter='All';
    render();status('Created '+name);
  }
  dialog.returnValue='';input.value='';
});
const themes=['system','light','dark'];
let theme=0;
byId('theme').addEventListener('click',()=>{
  theme=(theme+1)%themes.length;
  document.documentElement.dataset.uiTheme=themes[theme];
  byId('theme').title=byId('theme').querySelector('span').textContent='Theme: '+themes[theme];
});
// Accent choice: only the preset name is stored; the colors live in kit/sol-accents.css.
const ACCENT_KEY='sol-ui-demo-accent';
const accentInputs=[...document.querySelectorAll('#accents input')];
function applyAccent(name) {
  const known=accentInputs.some(input=>input.value===name) && name!=='indigo';
  if (known) document.documentElement.dataset.uiAccent=name;
  else delete document.documentElement.dataset.uiAccent;
  for (const input of accentInputs) input.checked=input.value===(known?name:'indigo');
}
function storeAccent(name) {
  try {
    if (name) localStorage.setItem(ACCENT_KEY,name);
    else localStorage.removeItem(ACCENT_KEY);
  } catch {}
}
try {applyAccent(localStorage.getItem(ACCENT_KEY));} catch {}
byId('accents').addEventListener('change',event=>{
  applyAccent(event.target.value);
  storeAccent(event.target.value);
  status('Accent: '+event.target.value);
});
byId('accent-reset').addEventListener('click',()=>{
  applyAccent(null);
  storeAccent(null);
  status('Accent reset');
});
render();
// The demo PWA is opt-in via a hosting query flag; embedded apps don't run this.
if (new URL(location.href).searchParams.has('pwa') && isSecureContext && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(()=>status('Offline demo setup unavailable'));
}
