// Exercise the actual toolbar swap before the synthetic long-label stress test.
import assert from 'node:assert/strict';

export async function checkSelection(page) {
  await page.waitForSelector('[data-ui-select-item]');
  const all = '[data-ui-select-all]';
  const focused = selector => page.evaluate(sel => {
    const el = document.activeElement;
    return el.matches(sel) && el.getClientRects().length > 0;
  }, selector);
  await page.focus(all);
  for (const key of ['Escape', 'Enter']) {
    await page.keyboard.press('Space');
    assert.ok(await focused('[data-bulk="done"]'), 'Select all should focus Mark done');
    assert.ok(await page.evaluate(() => {
      const bar = document.querySelector('[data-ui-bulkbar]');
      const least = matchMedia('(pointer:coarse)').matches ? 44 : 40; // buttons are compact under a mouse since 1.2
      return bar.scrollWidth <= bar.clientWidth + 1 &&
        [...bar.querySelectorAll('button')].every(b => b.offsetWidth >= least && b.offsetHeight >= least);
    }), 'Bulk actions should fit and have 44px targets on touch, 40px with a mouse');
    if (key === 'Enter') {
      for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
      assert.ok(await focused('[data-ui-select-clear]'), 'Tab should reach Cancel');
    }
    await page.keyboard.press(key);
    assert.ok(await focused(all), key + ' should return focus to Select all');
    assert.ok(await page.evaluate(() => document.querySelector('[data-ui-bulkbar]').hidden &&
      !document.querySelector('[data-ui-select-item]:checked')), 'Selection should clear');
  }
}
