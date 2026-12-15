// Client-side table sorting for small tables. Large or paginated data should sort on the server (use the event).
//   <table class="ui-table" data-ui-sortable> <th aria-sort="none"><button class="ui-sort">Due</button></th>
// Cells may carry data-sort-value for machine values (ISO dates, numbers). Uses Intl.Collator (numeric).
// Event: `ui:sort` on the table ({detail: {column, direction}}); call preventDefault() to sort elsewhere.
import {announce, prepare} from './live.js';

export function init(root = document) {
  const ac = new AbortController();
  const {signal} = ac;
  prepare(root.ownerDocument ?? root);
  for (const table of root.querySelectorAll('table[data-ui-sortable]')) {
    table.addEventListener('click', event => {
      const button = event.target.closest('.ui-sort');
      if (!button || !table.contains(button)) return;
      const th = button.closest('th');
      const direction = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
      const column = [...th.parentElement.children].indexOf(th);
      const go = table.dispatchEvent(new CustomEvent('ui:sort', {bubbles: true, cancelable: true, detail: {column, direction, header: th}}));
      for (const other of th.parentElement.children) if (other.hasAttribute('aria-sort')) other.setAttribute('aria-sort', 'none');
      th.setAttribute('aria-sort', direction);
      if (go) sortBody(table, column, direction);
      announce(`Sorted by ${button.textContent.trim()}, ${direction}`, {doc: table.ownerDocument});
    }, {signal});
  }
  return function destroy() { ac.abort(); };
}

export function sortBody(table, column, direction) {
  const collator = new Intl.Collator(table.ownerDocument.documentElement.lang || undefined, {numeric: true, sensitivity: 'base'});
  for (const body of table.tBodies) {
    const rows = [...body.rows];
    const key = row => { const cell = row.cells[column]; return cell?.dataset.sortValue ?? cell?.textContent.trim() ?? ''; };
    rows.sort((a, b) => collator.compare(key(a), key(b)) * (direction === 'ascending' ? 1 : -1));
    body.append(...rows); // moves rows; focus and selection state stay on the moved elements
  }
}
