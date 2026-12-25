// Start go run ./ui/cmd/uikit-serve first. Pass the origin to use a different port.
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {launch, open} from './lib.mjs';
import {resolvePins, groupPermissions} from '../../ui/js/inventory.js';

const axeSource = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const app = {id:'new',name:'Renamed'};
assert.deepEqual(resolvePins(['missing','new','new'], [app]), [app]);
assert.deepEqual(resolvePins({}, [app]), []);
const grant = {appId:'one',capability:'Files',scope:'Music'};
const groups = groupPermissions([grant,grant,{...grant,scope:'Downloads'},{...grant,appId:'two'}]);
assert.deepEqual(groups.map(g => g.permissions.length), [2,1]);

const browser = await launch();
try {
  for (const width of [320,390,768,1440]) {
    const p = await open(browser, (process.argv[2] || 'http://127.0.0.1:8080') + '/ui/examples/', {width});
    await Promise.all([p.waitForNavigation(), p.click('a[href="workspace/"]')]);
    if (width <= 390) await p.setViewport({width,height:690,hasTouch:true,isMobile:true});
    const count = selector => p.$$eval(selector, nodes => nodes.length);
    const click = async selector => { await p.waitForSelector(selector,{visible:true,timeout:2500}); await p.click(selector); };
    const go = async (id, title) => {
      await click('a[href="#' + id + '"]');
      await p.waitForFunction(t => document.querySelector('h1').textContent === t, {}, title);
    };
    async function layout(name) {
      const bad = await p.evaluate(() => [...document.querySelectorAll('body,main,.ui-setting,.ui-setting-text,.ui-setting-title,.ui-launcher a,.ui-button')]
        .filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.outerHTML.slice(0,90)));
      assert.deepEqual(bad, [], name + ' at ' + width + JSON.stringify(bad));
      if (width === 320) {
        await p.evaluate(axeSource);
        const violations = await p.evaluate(async () => (await axe.run(document)).violations.map(v => [v.id, v.nodes[0].target]));
        assert.deepEqual(violations, [], JSON.stringify(violations));
        const small = await p.evaluate(() => [...document.querySelectorAll('a:not(.ui-skip), button, label.ui-setting')]
          .filter(e => e.offsetWidth && (e.offsetWidth < 48 || e.offsetHeight < 48)).map(e => e.outerHTML.slice(0,100)));
        assert.deepEqual(small, []);
      }
      if (process.argv[3]) await p.screenshot({path:process.argv[3] + '/' + name + width + '.png',fullPage:true});
    }
    await layout('home');
    await go('apps','Apps');
    await layout('apps');
    const more = '[data-ui-menu]';
    await click(more);
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
    await go('home','Home');
    await p.reload();
    await p.waitForSelector('#view .ui-button',{timeout:2500});
    assert.match(await p.$eval('#view',e => e.textContent), /New event/);
    await click(more);
    await click('[role=menuitem]:nth-child(2)');
    assert.equal(await count(more),0);
    await go('settings','Settings');
    await layout('settings');
    await go('permissions','Permissions');
    assert.equal(await count('[role=switch]'),2);
    await layout('permissions');
    await go('settings','Settings');
    await go('connections','Connections');
    await layout('connections');
    assert.equal(await count('#view [data-variant=danger]'),0);
    for (const cancel of [true,false]) {
      await click(more);
      await click('[role=menuitem]:last-child');
      await p.waitForSelector('dialog[open]',{timeout:2500});
      assert.equal(await p.evaluate(() => document.activeElement.value),'cancel');
      if (cancel) await p.keyboard.press('Escape');
      else await click('[value=remove]');
      await p.waitForFunction(n => document.querySelectorAll('[data-ui-menu]').length === n && document.activeElement.hasAttribute('data-ui-menu'), {timeout:2500}, cancel ? 3 : 2);
    }
    await go('settings','Settings');
    await go('appearance','Appearance');
    await click('.ui-setting:last-child');
    await click('[role=menuitemradio]:last-child');
    await p.waitForSelector('html[data-ui-text=larger]',{timeout:2500});
    await layout('large');
    await go('apps','Apps');
    await layout('large-apps');
    if (width === 320) {
      await p.evaluate(() => {
        document.documentElement.removeAttribute('data-ui-text');
        document.documentElement.style.fontSize = '200%';
      });
      await go('settings','Settings');
      await go('connections','Connections');
      await layout('double');
      await click(more);
      await click('[role=menuitem]:last-child');
      await p.waitForSelector('dialog[open]');
      assert.equal(await p.evaluate(() => document.activeElement.id),'question');
      await p.keyboard.press('Tab');
      assert.equal(await p.evaluate(() => document.activeElement.value),'cancel');
      await p.keyboard.press('Escape');
    }
    assert.deepEqual(p.problems, []);
    console.log(width, 'passed');
    await p.close();
  }
} finally { await browser.close(); }
