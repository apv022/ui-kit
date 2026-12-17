import {checkHost} from './host.mjs';
import {checkSelection} from './selection.mjs';
// Run with the existing dev-only dependencies: FIREFOX=/path/to/firefox node firefox.mjs
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import {serve} from './lib.mjs';

const executablePath = process.env.FIREFOX;
if (!executablePath) throw new Error('Set FIREFOX to the Firefox executable');
const {server, origin} = await serve();
let browser;
try {
  browser = await puppeteer.launch({browser: 'firefox', executablePath, headless: true});
  for (const width of [500, 1440]) {
    const page = await browser.newPage();
    await page.setViewport({width, height: 900});
    await page.goto(origin + '/ui/examples/flow/');
    await page.waitForSelector('.ui-bulkbar');
    await checkSelection(page);
    const layout = await page.evaluate(() => {
      document.documentElement.dataset.uiText = 'larger';
      const bar = document.querySelector('.ui-bulkbar');
      bar.hidden = false;
      bar.querySelector('.ui-bulkbar-count').textContent = '9'.repeat(72) + ' selected';
      const action = document.createElement('button');
      action.className = 'ui-button';
      action.textContent = 'langeszusammengesetztesaktionswort'.repeat(4);
      bar.append(action);
      action.focus();
      return {client: bar.clientWidth, scroll: bar.scrollWidth, height: action.offsetHeight, focus: document.activeElement === action};
    });
    assert.ok(layout.scroll <= layout.client + 1 && layout.height >= 44 && layout.focus, JSON.stringify(layout));

    await page.goto(origin + '/ui/examples/');
    const trigger = '[data-ui-menu="demo-menu"]';
    await page.focus(trigger);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement.getAttribute('role') === 'menuitem');
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => document.activeElement.textContent.trim() === 'Duplicate');
    await page.keyboard.press('Escape');
    await page.waitForFunction(sel => document.activeElement.matches(sel) && !document.querySelector('#demo-menu').matches(':popover-open'), {}, trigger);

    const confirm = '[data-demo-confirm]';
    await page.focus(confirm);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => Boolean(document.activeElement.closest('dialog[open]')));
    await page.keyboard.press('Escape');
    await page.waitForFunction(sel => document.activeElement.matches(sel) && !document.querySelector('dialog[open]'), {}, confirm);
    await checkHost(page, origin, false);
    console.log(`Firefox ${width}px: toolbar reflow and focus; menu and dialog keyboard and host Back checks passed`);
    await page.close();
  }
} finally {
  try { await browser?.close(); } finally { server.close(); }
}
