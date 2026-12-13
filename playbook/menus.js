const trigger = document.getElementById('trigger');
const menu = document.getElementById('menu');
const items = () => [...menu.querySelectorAll('[role=menuitem]:not([aria-disabled=true])')];
function close(restore = true) {
  if (menu.hidden) return;
  menu.hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
  if (restore) trigger.focus();
}
function open(index = 0) {
  menu.hidden = false;
  trigger.setAttribute('aria-expanded', 'true');
  items().at(index)?.focus();
}
trigger.addEventListener('click', () => menu.hidden ? open() : close());
trigger.addEventListener('keydown', event => {
  if (event.key === 'ArrowDown') { event.preventDefault(); open(); }
  if (event.key === 'ArrowUp') { event.preventDefault(); open(-1); }
});
menu.addEventListener('keydown', event => {
  const list = items(), at = list.indexOf(document.activeElement);
  const move = {ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1}[event.key];
  if (move !== undefined) { event.preventDefault(); list.at(move % list.length)?.focus(); }
  else if (event.key === 'Escape') { event.preventDefault(); close(); }
  else if (event.key === 'Tab') close(false);
});
menu.addEventListener('click', event => {
  const item = event.target.closest('[role=menuitem]');
  if (!item || item.getAttribute('aria-disabled') === 'true') return;
  document.getElementById('picked').textContent = item.textContent + ' chosen';
  close();
});
document.addEventListener('pointerdown', event => {
  if (!menu.contains(event.target) && event.target !== trigger) close(false);
});
