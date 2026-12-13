import {mountUI} from '../kit/sol-ui.js';
const ui = mountUI();
const byId = id => document.getElementById(id);
const trigger=byId('trigger'), first=byId('first'), last=byId('last');
const menu=byId('test-menu'), dialog=byId('test-dialog');
const key=(element,k)=>element.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
const result = byId('result');
const lines=[];
let failures=0;
function check(desc, passes) {
  if(!passes) failures++;
  lines.push((passes?'PASS ':'FAIL ')+desc);
}
trigger.focus();
key(trigger,'ArrowDown');
check('ArrowDown opens menu and focuses first item', !menu.hidden&&document.activeElement===first);
key(first,'ArrowDown');
check('Menu skips disabled item', document.activeElement===last);
key(last,'ArrowDown');
check('Menu wraps to first item', document.activeElement===first);
key(first,'End');
check('End moves to last item', document.activeElement===last);
key(last,'Escape');
check('Escape dismisses menu and restores focus', menu.hidden&&document.activeElement===trigger);
trigger.click();
byId('outside').focus();
check('Focus outside dismisses menu without stealing focus', menu.hidden&&document.activeElement===byId('outside'));
trigger.click();
first.click();
check('Opening a dialog from the menu closes the menu', menu.hidden&&dialog.open);
check('Native dialog uses its autofocus target', document.activeElement===dialog.querySelector('button'));
dialog.addEventListener('close', async () => {
  check('Dialog close restores original menu trigger focus', document.activeElement===trigger);
  try {await referenceChecks();} catch (error) {check(String(error),false);}
  lines.push(`TOTAL ${lines.length} checks, ${lines.length-failures} passed, ${failures} failed`);
  result.textContent=lines.join('\n');
  result.dataset.status=failures?'fail':'pass';
}, {once:true});
check('Host dismiss consumes dialog',ui.dismiss());

function luminance(hex) {
  const digits = hex.slice(1);
  const full = digits.length===3 ? [...digits].map(c=>c+c).join('') : digits;
  const [r,g,b] = full.match(/../g).map(pair=>{
    const c = parseInt(pair,16)/255;
    return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
  });
  return .2126*r+.7152*g+.0722*b;
}

function contrast(doc,theme,preset='') {
  const style=doc.defaultView.getComputedStyle(doc.documentElement);
  const lightness=role=>luminance(style.getPropertyValue('--ui-'+role).trim());
  for (const [fg,bg,min=4.5] of [
    ['ink','surface'],['muted','surface'],['muted','bg'],['muted','soft'],['muted','fill'],['ink','fill'],['accent','fill'],
    ['accent','surface'],['accent','soft'],['on-accent','accent'],
    ['danger','danger-bg'],['success','success-bg'],['warning','warning-bg'],
    ['boundary','surface',3],['boundary','bg',3],['boundary','soft',3],
    ['accent','surface',3],['accent','bg',3]
  ]) {
    const a=lightness(fg), b=lightness(bg);
    const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    check((preset||'default')+' '+theme+' '+fg+'/'+bg+' '+ratio.toFixed(2),ratio>=min);
  }
}

async function referenceChecks() {
  check('Host can fall through when nothing is open',!ui.dismiss());
  trigger.click();
  check('Host dismiss restores menu focus',ui.dismiss() && document.activeElement===trigger);
  const frame=document.createElement('iframe');
  frame.title='Reference checks';
  frame.setAttribute("frameborder","0");
  frame.width=320;
  frame.height=720;
  const loaded=new Promise(resolve=>frame.onload=resolve);
  frame.src='../demo/';
  document.body.append(frame);
  try {
    await loaded;
    const doc=frame.contentDocument;
    const find=selector=>doc.querySelector(selector);
    const click=selector=>find(selector).click();
    for (const theme of ['light','dark']) {
      doc.documentElement.dataset.uiTheme=theme;
      contrast(doc,theme);
      for (const preset of ['indigo','teal','plum','rust','forest','graphite']) {
        doc.documentElement.dataset.uiAccent=preset;
        contrast(doc,theme,preset);
      }
      delete doc.documentElement.dataset.uiAccent;
      for (const width of [320,360,768,1440]) {
        frame.width=width;
        frame.getBoundingClientRect();
        for (const app of ['raygent','tasks']) {
          click('[data-view='+app+']');
          const root=doc.documentElement;
          const pane=find('#screen');
          const list=find('#entries');
          const label=theme+' '+width+' '+app;
          check(label+' fits',root.clientWidth===width && root.scrollWidth===width &&
            pane.scrollWidth<=pane.clientWidth && list.scrollWidth<=list.clientWidth);
          if (app==='raygent') {
            const bottom=find('#composer').getBoundingClientRect().bottom;
            check(label+' composer clears navigation',bottom<=(width<768 ?
              find('nav').getBoundingClientRect().top : root.clientHeight));
          } else {
            click('#select');
            click('#entries input');
            check(label+' selection is separate',find('#selection strong').textContent==='1 selected' &&
              find('progress').value===0);
            click('#cancel');
          }
        }
      }
    }
    // A short frame stands in for a phone with the keyboard open.
    for (const [width,height] of [[360,400],[320,360]]) {
      frame.width=width;
      frame.height=height;
      click('[data-view=raygent]');
      const label=width+'x'+height;
      const field=find('#composer textarea');
      field.value='First line\nSecond line';
      click('[data-panel]');
      const inside=selector=>{
        const box=find(selector).getBoundingClientRect();
        return box.top>=0 && box.bottom<=height && box.left>=0 && box.right<=width;
      };
      check(label+' artifact docks without a modal',!find('#dock').hidden && !find('#sheet').open &&
        doc.activeElement===find('[data-close-panel]'));
      field.focus();
      check(label+' Send and Close stay visible',inside('#composer [type=submit]') && inside('[data-close-panel]') &&
        doc.documentElement.scrollWidth===width);
      check(label+' two-line prompt is visible',inside('#composer textarea') && field.scrollHeight<=field.clientHeight+1);
      click('#composer [type=submit]');
      check(label+' sending keeps the artifact open',!find('#dock').hidden &&
        find('#entries li:last-child p').textContent==='First line\nSecond line' && doc.activeElement===field);
      field.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
      check(label+' Escape closes the dock and keeps typing focus',find('#dock').hidden && doc.activeElement===field);
      click('[data-panel]');
      click('[data-close-panel]');
      check(label+' Close restores focus',find('#dock').hidden && doc.activeElement===find('[data-panel]'));
    }
    // Accent picker: persists only the preset name, applies via data attribute, Reset clears both.
    const storage=doc.defaultView.localStorage;
    storage.removeItem('sol-ui-demo-accent');
    click('[data-view=raygent]');
    find('#accents input[value=teal]').click();
    check('Picker sets the accent attribute and stores only its name',
      doc.documentElement.dataset.uiAccent==='teal' && storage.getItem('sol-ui-demo-accent')==='teal');
    check('Accent colors come from CSS, not inline styles',!doc.querySelector('[style]') && !doc.documentElement.hasAttribute('style'));
    click('#accent-reset');
    check('Reset clears attribute, storage and selection',!('uiAccent' in doc.documentElement.dataset) &&
      storage.getItem('sol-ui-demo-accent')===null && find('#accents input[value=indigo]').checked);
    frame.width=1440;
    frame.height=720;
    click('[data-view=tasks]');
    click('.ui-list-item');
    check('Wide task details are inline',!find('#detail').hidden && !find('#sheet').open);
    find('#task-notes').value='Synthetic note';
    click('#save-note');
    click('.ui-list-item');
    check('Note retained in memory',find('#task-notes').value==='Synthetic note');
    click('[data-close-panel]');
    check('Focus returns to task',doc.activeElement===find('.ui-list-item'));
    click('#select');
    click('#entries input');
    click('#complete');
    click('[data-filter=Done]');
    check('Bulk completion and filter',doc.querySelectorAll('#entries input').length===1);
    click('#select');
    click('#entries input');
    click('#reopen');
    check('Reopening last done task shows empty state',find('#state').dataset.state==='empty');
  } finally {
    frame.remove();
    trigger.focus();
  }
}
