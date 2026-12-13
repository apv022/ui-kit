import {mountUI} from '../../kit/sol-ui.js';
// The only kit dependency: menu keyboard/focus behaviour. Delete this line and the data-menu attribute to go fully standalone.
mountUI();
const entries = [
  {text:'Departed 07:40, calm water', vessel:'ferry', time:'07:40'},
  {text:'Seal off the north rocks', vessel:'kayak', time:'09:15'},
  {text:'Return crossing, light chop', vessel:'ferry', time:'16:05'}
];
const $ = id => document.getElementById(id);
function render() {
  const vessel = document.querySelector('[name=vessel]:checked').value;
  const shown = entries.filter(entry => vessel === 'all' || entry.vessel === vessel);
  $('log').replaceChildren(...shown.map(entry => {
    const li = document.createElement('li');
    const small = document.createElement('small');
    small.textContent = entry.time + ' · ' + entry.vessel;
    li.append(entry.text, small);
    return li;
  }));
  $('empty').hidden = shown.length > 0;
}
document.querySelector('.hl-seg').addEventListener('change', render);
$('add').addEventListener('submit', event => {
  event.preventDefault();
  const note = $('note');
  const vessel = document.querySelector('[name=vessel]:checked').value;
  entries.push({text:note.value.trim(), vessel:vessel === 'all' ? 'ferry' : vessel, time:new Date().toTimeString().slice(0, 5)});
  note.value = '';
  render();
  note.focus();
});
$('clear').addEventListener('click', () => { entries.length = 0; render(); });
$('export').addEventListener('click', () => {
  const text = entries.map(entry => entry.time + ' ' + entry.text).join('\n');
  navigator.clipboard?.writeText(text).catch(() => {});
});
render();
