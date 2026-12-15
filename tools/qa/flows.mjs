// End-to-end checks of the example Tasks flow (ui/examples/flow/), driven like a person would.
import {open, sleep, activeInfo} from './lib.mjs';

const FLOW = '/ui/examples/flow/';

async function ready(page) {
  await page.waitForFunction(() => !document.querySelector('[data-list]').hasAttribute('aria-busy'), {timeout: 10000});
}
const settled = page => page.waitForFunction(() => !document.querySelector('[data-list] [data-state="pending"]'), {timeout: 10000});
const text = (page, sel) => page.$eval(sel, el => el.textContent.trim()).catch(() => null);
const visible = (page, sel) => page.$eval(sel, el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden').catch(() => false);
const mock = (page, fn) => page.evaluate(async name => { const m = await import('/ui/examples/flow/mock-api.js'); m[name](); }, fn);
const toastText = page => page.$$eval('.ui-toast', ts => ts.map(t => t.textContent.trim()));
async function clickToastAction(page, label) {
  await page.waitForFunction(l => [...document.querySelectorAll('.ui-toast button')].some(b => b.textContent.trim() === l), {timeout: 8000}, label);
  await page.evaluate(l => [...document.querySelectorAll('.ui-toast button')].find(b => b.textContent.trim() === l).click(), label);
}
async function setTitle(page, value) {
  await page.$eval('#edit-title', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); }, value);
}
async function submitEdit(page) {
  await page.click('[data-edit-form] [type="submit"]');
}
async function waitSaveState(page, want) {
  await page.waitForFunction(w => document.querySelector('[data-save-state]')?.textContent.trim() === w, {timeout: 8000}, want);
}

export async function testFlow(browser, origin, r) {
  const page = await open(browser, origin + FLOW);
  await ready(page);
  r.check('flow: loads and lists open tasks', (await text(page, '[data-count]')) === '5 tasks', await text(page, '[data-count]'));
  r.check('flow: shows when data was updated', /^Updated /.test(await text(page, '[data-sync-meta]')), await text(page, '[data-sync-meta]'));

  // Open a task from the list.
  await page.click('a.ui-row-link');
  await page.waitForSelector('[data-edit-form]');
  const url1 = new URL(page.url());
  r.check('flow: opening a task puts it in the URL', url1.searchParams.get('task'), url1.search);
  r.check('flow: focus moves to the task heading', (await activeInfo(page))?.text === 'Edit task', JSON.stringify(await activeInfo(page)));
  r.check('flow: page title names the task', /·/.test(await page.title()), await page.title());

  // Client validation with error summary.
  await setTitle(page, '');
  await submitEdit(page);
  await page.waitForSelector('[data-edit-form] [data-ui-error-summary]:not([hidden])');
  const focused = await activeInfo(page);
  r.check('flow: empty title shows the error summary and focuses it', focused?.text?.startsWith('There is a problem'), JSON.stringify(focused));
  r.check('flow: page title gains "Error:"', (await page.title()).startsWith('Error: '), await page.title());
  await page.click('[data-edit-form] [data-ui-error-summary] a');
  r.check('flow: summary link moves focus to the field', (await activeInfo(page))?.id === 'edit-title', JSON.stringify(await activeInfo(page)));

  // Successful save with pending state.
  await setTitle(page, 'Back up APK keys (copy 1)');
  await submitEdit(page);
  const pending = await page.$eval('[data-edit-form]', f => f.getAttribute('aria-busy'));
  r.check('flow: save shows a pending state', pending === 'true', pending);
  await waitSaveState(page, 'Saved');
  r.check('flow: saved title appears in the list', (await page.$$eval('.ui-row-title', ts => ts.map(t => t.textContent))).includes('Back up APK keys (copy 1)'));
  r.check('flow: error summary cleared after a good save', !(await visible(page, '[data-edit-form] [data-ui-error-summary]')));

  // Failure keeps input and offers retry.
  await mock(page, 'failNextRequest');
  await setTitle(page, 'Back up APK keys (copy 2)');
  await submitEdit(page);
  await page.waitForSelector('[data-form-alert] .ui-alert[data-tone="danger"]');
  r.check('flow: failed save explains and keeps input', (await page.$eval('#edit-title', el => el.value)) === 'Back up APK keys (copy 2)');
  r.check('flow: failure alert takes focus', (await activeInfo(page))?.text?.startsWith("Couldn't save"), JSON.stringify(await activeInfo(page)));
  await page.click('[data-form-alert] .ui-alert button');
  await waitSaveState(page, 'Saved');
  r.check('flow: Try again saves', true);

  // Conflict.
  await mock(page, 'conflictNextSave');
  await setTitle(page, 'Back up APK keys (mine)');
  await submitEdit(page);
  await page.waitForSelector('[data-form-alert] .ui-alert[data-tone="warning"]');
  r.check('flow: conflict shows both choices', (await page.$$eval('[data-form-alert] button', bs => bs.map(b => b.textContent.trim()))).join('|') === 'Use their version|Keep mine');
  await page.evaluate(() => [...document.querySelectorAll('[data-form-alert] button')].find(b => b.textContent.trim() === 'Keep mine').click());
  await waitSaveState(page, 'Saved');
  r.check('flow: Keep mine saves my version', (await page.$eval('#edit-title', el => el.value)) === 'Back up APK keys (mine)');

  // Server-side validation maps to the same summary.
  await page.$eval('#edit-list', el => { el.value = 'Sol'; });
  await setTitle(page, 'Move Forgejo repos to Ritbox');
  await submitEdit(page);
  await page.waitForSelector('[data-edit-form] [data-ui-error-summary]:not([hidden])');
  r.check('flow: server validation error shows in the summary', /already in Sol/.test(await text(page, '[data-edit-form] [data-ui-error-summary]')), await text(page, '[data-edit-form] [data-ui-error-summary]'));

  // Unsaved changes guard on navigation.
  await page.click('a[data-filter="all"]');
  await page.waitForSelector('dialog[role="alertdialog"][open]');
  r.check('flow: leaving with unsaved edits asks first', (await text(page, 'dialog[role="alertdialog"] h2')) === 'Discard your changes?');
  r.check('flow: Keep editing is focused by default', (await activeInfo(page))?.text === 'Keep editing');
  await page.keyboard.press('Escape');
  await sleep(100);
  r.check('flow: Escape keeps the edits', new URL(page.url()).searchParams.get('filter') === null && (await page.$eval('#edit-title', el => el.value)) === 'Move Forgejo repos to Ritbox');
  await page.click('a[data-filter="all"]');
  await page.waitForSelector('dialog[role="alertdialog"][open]');
  await page.evaluate(() => [...document.querySelectorAll('dialog[role="alertdialog"] button')].find(b => b.textContent.trim() === 'Discard changes').click());
  await page.waitForFunction(() => new URL(location.href).searchParams.get('filter') === 'all');
  r.check('flow: Discard changes navigates', true);

  // Offline through the settings sheet.
  await page.click('[data-ui-dialog="settings"]');
  await page.waitForSelector('#settings[open]');
  await page.click('input[name="net"][value="offline"]');
  await page.keyboard.press('Escape');
  await sleep(100);
  r.check('flow: offline banner appears', await visible(page, '[data-offline-banner]'));
  r.check('flow: data marked as not up to date', /^Not up to date/.test(await text(page, '[data-sync-meta]')), await text(page, '[data-sync-meta]'));
  await page.click('a.ui-row-link');
  await page.waitForSelector('[data-edit-form]');
  await setTitle(page, 'Offline edit');
  await submitEdit(page);
  await page.waitForSelector('[data-form-alert] .ui-alert');
  r.check('flow: offline save says so and keeps input', /offline/.test(await text(page, '[data-form-alert]')) && (await page.$eval('#edit-title', el => el.value)) === 'Offline edit');
  await page.click('[data-ui-dialog="settings"]');
  await page.waitForSelector('#settings[open]');
  await page.click('input[name="net"][value="normal"]');
  await page.click('#settings [data-ui-close]');
  await page.click('[data-form-alert] .ui-alert button');
  await waitSaveState(page, 'Saved');
  r.check('flow: retry after reconnecting saves', true);

  // Bulk: mark done with undo.
  await page.goto(origin + FLOW, {waitUntil: 'networkidle0'});
  await ready(page);
  const boxes = await page.$$('input[data-ui-select-item]');
  await boxes[0].click();
  await boxes[1].click();
  r.check('flow: bulk bar shows the count', (await text(page, '[data-ui-count]')) === '2 selected');
  r.check('flow: toolbar hides while selecting', !(await visible(page, '[data-ui-toolbar]')));
  await page.click('[data-bulk="done"]');
  await page.waitForFunction(() => document.querySelector('[data-count]').textContent === '3 tasks', {timeout: 8000});
  r.check('flow: mark done removes from Open optimistically', true);
  await clickToastAction(page, 'Undo');
  await page.waitForFunction(() => document.querySelector('[data-count]').textContent === '5 tasks', {timeout: 8000});
  await settled(page);
  r.check('flow: Undo brings them back', true);

  // Bulk failure rolls back.
  await mock(page, 'failNextRequest');
  await (await page.$$('input[data-ui-select-item]'))[0].click();
  await page.click('[data-bulk="done"]');
  await page.waitForFunction(() => [...document.querySelectorAll('.ui-toast')].some(t => t.textContent.includes("Couldn't update")), {timeout: 8000});
  r.check('flow: failed bulk update rolls back with Retry', (await text(page, '[data-count]')) === '5 tasks' && (await toastText(page)).some(t => t.includes('Retry')), `${await text(page, '[data-count]')} / ${JSON.stringify(await toastText(page))}`);

  // Delete with confirm and undo.
  await page.evaluate(() => document.querySelectorAll('.ui-toast [aria-label="Dismiss notification"]').forEach(b => b.click()));
  await (await page.$$('input[data-ui-select-item]'))[0].click();
  await page.click('[data-bulk="delete"]');
  await page.waitForSelector('dialog[role="alertdialog"][open]');
  r.check('flow: delete asks first with Cancel focused', (await activeInfo(page))?.text === 'Cancel');
  await page.evaluate(() => [...document.querySelectorAll('dialog[role="alertdialog"] button')].at(-1).click());
  await page.waitForFunction(() => document.querySelector('[data-count]').textContent === '4 tasks', {timeout: 8000});
  await clickToastAction(page, 'Undo');
  await page.waitForFunction(() => document.querySelector('[data-count]').textContent === '5 tasks', {timeout: 8000});
  await settled(page);
  r.check('flow: delete then Undo restores', true);

  // Search and empty results.
  await page.$eval('#q', el => { el.value = ''; });
  await page.type('#q', 'passport');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('[data-count]').textContent === '1 task');
  r.check('flow: search filters and updates the URL', new URL(page.url()).searchParams.get('q') === 'passport');
  await page.$eval('#q', el => { el.value = ''; });
  await page.type('#q', 'zzzz');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.ui-empty h2')?.textContent.startsWith('No tasks match'));
  r.check('flow: no results says so with a way out', (await page.$$eval('[data-list] .ui-empty a', as => as.map(a => a.textContent))).includes('Clear search'));
  await page.goBack();
  await page.waitForFunction(() => document.querySelector('[data-count]').textContent === '1 task');
  r.check('flow: Back restores the previous search', (await page.$eval('#q', el => el.value)) === 'passport');

  // Filter tabs.
  await page.goto(origin + FLOW + '?filter=done', {waitUntil: 'networkidle0'});
  await ready(page);
  r.check('flow: filter from URL survives reload', (await page.$eval('a[aria-current="page"][data-filter]', a => a.dataset.filter)) === 'done');

  // Not found.
  await page.goto(origin + FLOW + '?task=999', {waitUntil: 'networkidle0'});
  await ready(page);
  await page.waitForFunction(() => document.querySelector('[data-detail] h2')?.textContent === "This task isn't here");
  r.check('flow: unknown task shows not found with a way back', true);

  // New task dialog: validation, guard, create.
  await page.goto(origin + FLOW, {waitUntil: 'networkidle0'});
  await ready(page);
  await page.click('[data-ui-dialog="new-task"]');
  await page.waitForSelector('#new-task[open]');
  r.check('flow: new task dialog focuses the title', (await activeInfo(page))?.id === 'new-title');
  await page.click('#new-task [type="submit"]');
  await page.waitForSelector('#new-task [data-ui-error-summary]:not([hidden])');
  r.check('flow: empty new task shows the summary', true);
  await page.type('#new-title', 'Buy printer paper');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog[role="alertdialog"][open]');
  r.check('flow: Escape with typed text asks before discarding', (await text(page, 'dialog[role="alertdialog"] h2')) === 'Discard changes?');
  await page.evaluate(() => [...document.querySelectorAll('dialog[role="alertdialog"] button')].find(b => b.textContent.trim() === 'Keep editing').click());
  await sleep(100);
  r.check('flow: Keep editing keeps the dialog and text', (await page.$eval('#new-task', d => d.open)) && (await page.$eval('#new-title', el => el.value)) === 'Buy printer paper');
  await page.click('#new-task [type="submit"]');
  await page.waitForFunction(() => !document.querySelector('#new-task').open, {timeout: 8000});
  await page.waitForSelector('[data-edit-form]');
  r.check('flow: created task opens in the detail', (await page.$eval('#edit-title', el => el.value)) === 'Buy printer paper');

  // Refresh failure keeps the last good data.
  await mock(page, 'failNextRequest');
  await page.click('[data-refresh]');
  await page.waitForFunction(() => [...document.querySelectorAll('.ui-toast')].some(t => t.textContent.includes("Couldn't refresh")), {timeout: 8000});
  r.check('flow: failed refresh keeps data and offers Retry', /^Not up to date/.test(await text(page, '[data-sync-meta]')) && (await text(page, '[data-count]')) === '6 tasks', `${await text(page, '[data-sync-meta]')} / ${await text(page, '[data-count]')}`);

  r.check('flow: no console errors on wide screens', page.problems.length === 0, page.problems.join('; '));
  await page.close();

  // Compact list/detail.
  const phone = await open(browser, origin + FLOW, {width: 390, height: 844});
  await ready(phone);
  r.check('flow (390px): detail hidden until a task is chosen', !(await visible(phone, '[data-detail]')));
  await phone.click('a.ui-row-link');
  await phone.waitForSelector('[data-edit-form]');
  r.check('flow (390px): detail replaces the list', !(await visible(phone, '.ui-list-pane')) && await visible(phone, '[data-back]'));
  await phone.click('[data-back]');
  await phone.waitForFunction(() => !new URL(location.href).searchParams.get('task'));
  const back = await activeInfo(phone);
  r.check('flow (390px): Back returns focus to the task row', back?.tag === 'A' && back.text.startsWith('Back up APK'), JSON.stringify(back));
  r.check('flow (390px): no console errors', phone.problems.length === 0, phone.problems.join('; '));
  await phone.close();
}
