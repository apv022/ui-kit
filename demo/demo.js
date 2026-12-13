import {mountUI} from '../kit/sol-ui.js';
mountUI();
const byId = id => document.getElementById(id);
const views = {
  raygent:{title:'Raygent',create:'New conversation',rows:[{text:'What are we working on?',meta:'Raygent · Demo',role:'message'},{text:'Make the apps calmer and easier to use on my phone.',meta:'You',role:'message'}]},
  tasks:{title:'Tasks',create:'New task',rows:[{text:'Check narrow-screen layouts',meta:'Today',role:'check'},{text:'Try Android Back from a menu',meta:'This week',role:'check'},{text:'Review offline and empty states',meta:'This week',role:'check'}]},
  files:{title:'Files',create:'New folder',rows:['Design references','Release notes','Sol screenshots'].map(text=>({text}))},
  calendar:{title:'Calendar',create:'New event',rows:['09:00 · Design review','11:30 · Sol QA','15:00 · Release planning'].map(text=>({text}))}
};
let current = 'raygent';
const dialog = byId('new');
const status = text => {byId('status').textContent=text;};
function badge(text) {
  const item=document.createElement('span');item.className='ui-chip';item.textContent=text;return item;
}
function taskStatus() {
  const rows=views.tasks.rows;
  byId('view-meta').replaceChildren(badge(rows.filter(row=>row.done).length+' of '+rows.length+' complete'));
}
const render = () => {
  const {title,create,rows} = views[current];
  byId('title').textContent = title;
  byId('create').textContent = create;
  byId('new-title').textContent = create;
  byId('composer').hidden=current!=='raygent';
  const meta=byId('view-meta');
  meta.hidden=!['raygent','tasks'].includes(current);
  if (current==='raygent') meta.replaceChildren(badge('Chat'),badge('Local demo · no model'));
  if (current==='tasks') taskStatus();
  byId('entries').replaceChildren(...rows.map(row => {
    const li=document.createElement('li');
    if (row.role==='check') {
      const label=document.createElement('label');label.className='ui-check';
      const input=document.createElement('input');input.type='checkbox';input.checked=!!row.done;
      const text=document.createElement('span');text.className='ui-list-item';
      const title=document.createElement('span');title.textContent=row.text;
      const detail=document.createElement('small');detail.textContent=row.meta;
      input.addEventListener('change',()=>{row.done=input.checked;taskStatus();status(input.checked?'Task completed':'Task reopened');});
      text.append(title,detail);label.append(input,text);li.append(label);
    } else if (row.role==='message') {
      const message=document.createElement('article');message.className='ui-message ui-stack';
      const author=document.createElement('strong');author.textContent=row.meta;
      const body=document.createElement('p');body.textContent=row.text;
      message.append(author,body);li.append(message);
    } else li.textContent=row.text;
    return li;
  }));
  for (const btn of document.querySelectorAll('[data-view]')) {
    if (btn.dataset.view === current) btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  }
};
for (const btn of document.querySelectorAll('[data-view]')) btn.addEventListener('click', () => {
  current=btn.dataset.view;status('Demo data only');render();
});
byId('refresh').addEventListener('click',()=>status('Demo list refreshed'));
byId('composer').addEventListener('submit',event=>{
  event.preventDefault();
  const field=event.currentTarget.elements.message;
  const text=field.value.trim();
  if(!text) return;
  views.raygent.rows.push({text,meta:'You',role:'message'});
  field.value='';
  render();status('Message added locally');
});
dialog.addEventListener('close', () => {
  const input=dialog.querySelector('input');
  const name=input.value.trim();
  if (dialog.returnValue==='save' && name) {
    if (current==='raygent') {
      views.raygent.rows=[{text:'Start a draft in '+name+'.',meta:'Raygent · Demo',role:'message'}];
    } else {
      const row={text:name};
      if (current==='tasks') Object.assign(row,{role:'check',meta:'Inbox'});
      views[current].rows.push(row);
    }
    render();status('Created '+name);
  }
  dialog.returnValue='';input.value='';
});
const themes=['system','light','dark'];
let theme=0;
byId('theme').addEventListener('click',()=>{
  theme=(theme+1)%themes.length;
  document.documentElement.dataset.uiTheme=themes[theme];
  byId('theme').textContent='Theme: '+themes[theme];
});
render();
// The demo PWA is opt-in via a hosting query flag; embedded apps don't run this.
if (new URL(location.href).searchParams.has('pwa') && isSecureContext && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(()=>status('Offline demo setup unavailable'));
}
