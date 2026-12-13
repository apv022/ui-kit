const region = document.getElementById('region');
const content = document.getElementById('content');
const text = {
  empty: 'Nothing here yet. Create your first item.',
  loading: 'Loading items\u2026',
  error: 'Could not load items.'
};
function show(kind) {
  region.dataset.state = kind;
  region.textContent = text[kind] ?? '';
  content.hidden = !!kind;
  if (kind === 'error') {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'st-btn';
    retry.textContent = 'Retry';
    retry.addEventListener('click', () => show(''));
    region.append(retry);
  }
}
for (const button of document.querySelectorAll('[data-state]')) {
  if (button.closest('.st-controls')) button.addEventListener('click', () => show(button.dataset.state));
}
