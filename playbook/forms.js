const form = document.getElementById('form');
const field = form.elements.name;
const error = document.getElementById('name-err');
form.addEventListener('submit', event => {
  event.preventDefault();
  const bad = !field.value.trim();
  if (bad) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
  error.hidden = !bad;
  document.getElementById('saved').textContent = bad ? '' : 'Saved locally.';
  if (bad) field.focus();
});
