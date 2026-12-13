import {mountUI} from '../kit/sol-ui.js';
mountUI();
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
dialog.addEventListener('close', () => {
  check('Dialog close restores original menu trigger focus', document.activeElement===trigger);
  result.textContent=lines.join('\n');
  result.dataset.status=failures?'fail':'pass';
}, {once:true});
dialog.close();
