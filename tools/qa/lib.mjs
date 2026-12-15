// Shared helpers for the QA harness: a tiny static server (Node built-ins only) and a headless Chromium.
import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {extname, join, normalize, resolve, sep} from 'node:path';
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';

export const ROOT = resolve(import.meta.dirname, '../..');
const TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};

export function serve(root = ROOT) {
  const server = http.createServer(async (req, res) => {
    try {
      let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
      let file = join(root, path);
      if (!file.startsWith(root + sep) && file !== root) throw new Error('outside');
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, {'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff'});
      res.end(body);
    } catch {
      res.writeHead(404, {'content-type': 'text/plain'});
      res.end('not found');
    }
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok({server, origin: `http://127.0.0.1:${server.address().port}`})));
}

export async function launch() {
  return puppeteer.launch({executablePath: await chromium.executablePath(), args: chromium.args, headless: true});
}

/** Open a page that records console errors, page errors and failed requests. */
export async function open(browser, url, {width = 1280, height = 800, scheme = 'light', reducedMotion = false} = {}) {
  const page = await browser.newPage();
  page.problems = [];
  page.on('console', m => { if (m.type() === 'error') page.problems.push(`console: ${m.text()}`); });
  page.on('pageerror', e => page.problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', r => page.problems.push(`requestfailed: ${r.url()}`));
  page.on('dialog', d => d.dismiss());
  // Every page starts from default appearance; stored choices from an earlier page would hide the scheme under test.
  await page.evaluateOnNewDocument(() => { try { localStorage.removeItem('ui-prefs'); } catch {} });
  await page.setViewport({width, height});
  await page.emulateMediaFeatures([{name: 'prefers-color-scheme', value: scheme}, {name: 'prefers-reduced-motion', value: reducedMotion ? 'reduce' : 'no-preference'}]);
  await page.goto(url, {waitUntil: 'networkidle0'});
  return page;
}

export const sleep = ms => new Promise(ok => setTimeout(ok, ms));

export async function activeInfo(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    return el ? {tag: el.tagName, text: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 60), role: el.getAttribute('role'), id: el.id} : null;
  });
}

/** Collect results as {name, pass, detail}. */
export class Results {
  constructor() { this.items = []; }
  check(name, pass, detail = '') { this.items.push({name, pass: Boolean(pass), detail: String(detail)}); return pass; }
  get failed() { return this.items.filter(i => !i.pass); }
}
