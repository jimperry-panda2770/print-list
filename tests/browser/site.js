'use strict';
/* Gives every test its own copy of the app, on its own address, in a folder like GitHub Pages uses.
   The copy can be changed while the app is open, which is how a published update looks to a phone. */
const base = require('@playwright/test'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { serve } = require('../../scripts/serve.js'), { readApp } = require('../../scripts/project.js');
const ROOT = path.join(__dirname, '..', '..'), APP = readApp(ROOT), FOLDER = 'print-list', KEY = 'printlist.token';
const { NOON, TOKEN, shop } = require('../samples.js'), { pretend } = require('./shop.js');
const { expect } = base;
const OPEN = { 'Access-Control-Allow-Origin': '*' };
// Google's sign-in button, pretended. Tapping it hands over a made-up note.
const GOOGLE = `window.google = { accounts: { id: { initialize(o) { this.o = o; window.asked = o.client_id; }, renderButton(box) { const b = document.createElement('button'); b.textContent = 'Sign in with Google'; b.onclick = () => this.o.callback({ credential: window.note || 'made-up-note' }); box.append(b); }, disableAutoSelect() { window.forgotten = true; } } } };`;
const SKIP = /^(node_modules|\.git|test-results|playwright-report|docs)([\\/]|$)/;

const test = base.test.extend({
  // Every page is watched for errors and blocked content. A test that expects some can empty the list.
  errors: [async ({ context }, use) => {
    const errors = [];
    const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
    context.on('page', watch);
    await use(errors);
    base.expect(errors, 'errors in the page').toEqual([]);
  }, { auto: true }],

  site: async ({ context, errors }, use) => {
    void errors;
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pwa-site-')), broken = new Set(), outside = [];
    fs.cpSync(ROOT, root, { recursive: true, filter: from => !SKIP.test(path.relative(ROOT, from)) });
    const server = await serve({ getRoot: () => root, folder: FOLDER, answer: name => (broken.has(name) ? 500 : 0) });
    // Nothing in a test may reach the internet. Any attempt is written down.
    // The app's own security policy stops outside requests too, and a blocked one shows up as an error.
    await context.route(url => url.origin !== new URL(server.url).origin && /^https?:/.test(url.href), route => { outside.push({ url: route.request().url(), body: route.request().postData() }); return route.abort(); });

    const site = {
      url: server.url, root, broken, outside, app: APP,
      edit(name, from, to) { const file = path.join(root, name), text = fs.readFileSync(file, 'utf8'), next = text.replace(from, to); if (next === text) throw new Error(`Nothing changed in ${name}`); fs.writeFileSync(file, next); },
      // Publishes a new version, the way a release would.
      publish(version, main = 'Something new.') {
        site.edit('version.js', /\n {2}version: '[^']+'/, `\n  version: '${version}'`);
        site.edit('version.js', 'notes: [', `notes: [\n    { version: '${version}', date: 'January 1, 2027', main: '${main}', items: ['${main}'] },`);
      },
      // Opens the app at a fixed day and time, already signed in. as: Robin is the admin, Fern and Moss are clients, null is nobody.
      // tour: true shows the walkthrough, as on a new phone. more: other things already on the device. at: what comes after the address.
      // Gives back the pretend script, which knows what it was asked and what is saved now.
      async open(page, as = 'Robin', start = shop(), { more = {}, tour = false, at = '' } = {}) {
        const script = pretend(start, as || undefined); await page.context().route(url => url.href === site.script, async route => { const r = await script.answer(route.request().postData()); return r === 'offline' ? route.abort() : route.fulfill({ json: r, headers: OPEN }); });
        await page.context().route('https://accounts.google.com/**', route => route.fulfill({ contentType: 'text/javascript', body: GOOGLE }));
        await page.clock.install({ time: new Date(NOON) }); await page.goto(`${server.url}icon-192.png`);
        await page.evaluate(([k, t, m]) => { if (t) localStorage.setItem(k, t); for (const [n, v] of Object.entries(m)) localStorage.setItem(n, v); }, [KEY, as && JSON.stringify(TOKEN), { 'print-list.version': JSON.stringify(APP.version), ...(tour ? {} : { 'printlist.tour11.Admin.Robin': '1', 'printlist.tour11.Client.Fern': '1', 'printlist.tour11.Client.Moss': '1', 'print-list.tasks': JSON.stringify(Object.fromEntries((APP.tasks || []).map(t => [t.id, 'before']))) }), ...more }]);
        await page.goto(server.url + at); await page.locator('#main h1').filter({ hasNotText: 'Loading' }).first().waitFor(); await page.waitForTimeout(80); return script;
      },
      // The address of the private script, from config.js. Nothing in a test really goes there.
      script: /['"](https:[^'"]+\/exec)['"]/.exec(fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8'))[1],
      // Waits until the app is saved on the device and in charge of its own page.
      ready: page => page.evaluate(async () => { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(done => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true })); }),
      key: KEY
    };
    await use(site);
    base.expect(outside, 'requests to other websites').toEqual([]);
    await server.close(); fs.rmSync(root, { recursive: true, force: true });
  }
});

const raw = (page, key) => page.evaluate(k => localStorage.getItem(k), key), saved = async (page, key) => JSON.parse(await raw(page, key));
const everything = page => page.evaluate(() => ({ ...localStorage }));
// The app has two kinds of pop-ups: its own, and the kit's for More, Help, What's new and voting.
const sheet = page => page.locator('dialog[open]:not(.working, #ksheet, #kfeed, #leave)'), feed = page => page.locator('dialog#kfeed'), kit = page => page.locator('dialog#ksheet'), busy = page => page.locator('dialog.working'), title = page => page.locator('main h1'), notice = page => page.locator('#notice');
// The final message covers the screen for a moment. This closes it, the way waiting would.
const settle = async page => { await page.waitForTimeout(60); await expect(busy(page).and(page.locator('[data-look=on][open]'))).toHaveCount(0, { timeout: 20_000 }); await page.evaluate(() => { if (!Working.on) Working.off(); }); };
const go = async (page, tab) => { const at = page.locator('nav#nav button', { hasText: tab }); if (await at.count()) return at.click(); await more(page, tab); };
const more = async (page, name) => { await page.locator('nav#nav [data-key=nav-more]').click(); if (name) await kit(page).locator('.line', { hasText: name }).first().click(); };
// A button, by its full name, in the open pop-up, or on the screen behind it. Then waits until whatever it does is finished.
const tap = async (page, name) => { const box = await feed(page).isVisible() ? feed(page) : await sheet(page).count() ? sheet(page).last() : await kit(page).isVisible() ? kit(page) : page.locator('body'); await box.getByRole('button', { name, exact: typeof name === 'string' }).first().click(); await settle(page); };
// The three dots on a card, then a choice.
const dots = async (page, card, choice) => { await page.getByRole('button', { name: `More for ${card}`, exact: true }).first().click(); if (choice) await tap(page, choice); };
const card = (page, text) => page.locator('main li.card', { hasText: text });

// Answers from outside services, made up here. Nothing in a test reaches the real ones.
const answer = async (page, address, reply) => { const got = []; await page.context().route(`${address}**`, route => { got.push({ url: route.request().url(), body: route.request().postData() }); const r = reply(got.length); return r === 'offline' ? route.abort() : route.fulfill({ json: r, headers: { 'Access-Control-Allow-Origin': '*' } }); }); return got; };

module.exports = { test, expect, APP, ROOT, FOLDER, KEY, raw, saved, everything, sheet, kit, feed, busy, title, notice, settle, go, more, tap, dots, card, answer };
