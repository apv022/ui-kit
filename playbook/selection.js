const rows = ['Book the morning ferry', 'Pick up trail snacks', 'Send the route to Sam', 'Charge the camera'];
const $ = id => document.getElementById(id);
const list = $('list'), bulk = $('bulk'), toolbar = $('toolbar');
for (const text of rows) {
  const li = document.createElement('li');
  const label = document.createElement('label');
  label.className = 'sl-row';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('aria-label', 'Select ' + text);
  input.hidden = true;
  const span = document.createElement('span');
  span.textContent = text;
  label.append(input, span);
  li.append(label);
  list.append(li);
}
const boxes = () => [...list.querySelectorAll('input')];
function update() {
  const picked = boxes().filter(box => box.checked);
  $('count').textContent = picked.length + ' selected';
  for (const button of bulk.querySelectorAll('[data-needs]')) button.disabled = !picked.length;
  for (const box of boxes()) box.closest('li').toggleAttribute('data-selected', box.checked);
}
function selecting(on) {
  bulk.hidden = !on;
  toolbar.hidden = on;
  for (const box of boxes()) { box.hidden = !on; box.checked = false; }
  update();
  (on ? boxes()[0] : $('select')).focus();
}
$('select').addEventListener('click', () => selecting(true));
$('cancel').addEventListener('click', () => selecting(false));
list.addEventListener('change', update);
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !bulk.hidden) selecting(false); });
function mark(done) {
  for (const box of boxes().filter(item => item.checked)) box.closest('label').toggleAttribute('data-done', done);
  selecting(false);
}
$('complete').addEventListener('click', () => mark(true));
$('reopen').addEventListener('click', () => mark(false));
