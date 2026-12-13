const dialog = document.getElementById('dialog');
const open = document.getElementById('open');
open.addEventListener('click', () => dialog.showModal());
dialog.addEventListener('close', () => {
  const name = dialog.querySelector('input');
  document.getElementById('result').textContent =
    dialog.returnValue === 'save' && name.value.trim() ? 'Created ' + name.value.trim() : 'Cancelled';
  name.value = '';
});
