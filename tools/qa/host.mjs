// Run against the isolated shell with Puppeteer or Playwright.
import assert from 'node:assert/strict';

export async function checkHost(page, origin, touch) {
  const back = () => page.evaluate(() => window.uiDismissTop());
  const activate = async selector => {
    if (touch) await page.tap(selector);
    else {
      await page.focus(selector);
      await page.keyboard.press('Enter');
    }
  };
  const picker = '[data-ui-dialog="picker"]';
  await page.goto(origin + '/tools/qa/host.html');
  await activate('main button');
  await page.waitForSelector('#editor[open] input:focus');
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  assert.ok(await page.evaluate(touch => {
    const sheet = document.querySelector('#editor');
    const style = getComputedStyle(sheet);
    return style.paddingBottom === '20px' && style.getPropertyValue('--ui-focus').trim() === '#a6c8ff' &&
      sheet.scrollWidth <= sheet.clientWidth && [...sheet.querySelectorAll('.ui-button')].every(el =>
        el.offsetWidth >= (touch ? 44 : 32) && el.offsetHeight >= (touch ? 44 : 32));
  }, touch), 'Host appearance, inset, sheet width and target size');
  for (const dirty of [false, true]) {
    if (dirty) {
      await page.focus('#editor input');
      await page.keyboard.press('End');
      await page.keyboard.type(' photos');
    }
    await activate(picker);
    await page.waitForSelector('#picker[open]:focus-within');
    if (dirty) await page.evaluate(() => document.activeElement.blur());
    // Native focus can return before the kit processes the queued close event.
    await page.evaluate(() => {
      const dialog = document.querySelector('#picker');
      dialog.dataset.closing = '';
      dialog.addEventListener('ui:dialog-close', () => { delete dialog.dataset.closing; }, {once: true});
    });
    assert.equal(await back(), true);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map(d => d.id)),
      ['editor'], 'Back should dismiss the picker alone, even when the editor has a draft');
    await page.waitForFunction(() => !document.querySelector('#picker[data-closing]'));
    await page.waitForSelector(picker + ':focus');
  }
  assert.equal(await back(), true);
  await page.waitForSelector('[role="alertdialog"] button:focus');
  await page.keyboard.press('Enter'); // Keep editing
  await page.waitForFunction(() => !document.querySelector('[role="alertdialog"]'));
  await page.waitForSelector(picker + ':focus');
  assert.equal(await page.$eval('#editor input', el => el.value), 'Renew passport photos');
  assert.equal(await back(), true);
  await page.waitForSelector('[role="alertdialog"] button:focus');
  await activate('[role="alertdialog"][open] [data-variant="danger"]');
  await page.waitForSelector('main button:focus');
  assert.equal(await back(), false, 'Navigation can resume after the final layer closes');
}
