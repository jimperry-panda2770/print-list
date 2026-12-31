'use strict';
// Offline use, the service worker and installing. The list is never kept on the phone, so without a signal the app opens and says so.
const fs = require('node:fs'), { test, expect, FOLDER, raw, everything, kit, title, notice, go, more, tap } = require('./site.js'), { TOKEN } = require('../samples.js'), { offlineFiles } = require('../../scripts/project.js');

test('every file is kept on the device, in this app’s own folder', async ({ page, site }) => {
  await site.open(page); await site.ready(page); const state = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready, kept = {}; for (const n of await caches.keys()) kept[n] = (await (await caches.open(n)).keys()).map(q => new URL(q.url).pathname).sort(); return { scope: new URL(r.scope).pathname, kept }; });
  const at = f => `/${FOLDER}/${f === './' ? '' : f}`; expect(state.scope).toBe(at('./')); expect(state.kept).toEqual({ [`printlist-${site.app.version}`]: offlineFiles(fs.readFileSync(`${site.root}/sw.js`, 'utf8')).map(at).sort() });
});
test('names, prints and prices are never kept on the phone', async ({ page, site }) => {
  await site.open(page); await site.ready(page); for (const t of ['Approved', 'Queue', 'Calendar', 'Costs', 'Invoices', 'Review']) await go(page, t); await tap(page, 'Approve, Tiny boat'); const all = JSON.stringify(Object.values(await everything(page))) + await page.evaluate(async () => { let t = ''; for (const n of await caches.keys()) { const c = await caches.open(n); for (const q of await c.keys()) if (/json|script|html/.test((await c.match(q)).headers.get('content-type') || '')) t += await (await c.match(q)).text(); } return t; }); expect(all).not.toMatch(/Fern|Moss|Tiny boat|Desk hook|3\.83/);
});
test('without a signal the app still opens, keeps the sign-in, says what is wrong, and comes back', async ({ page, context, site, errors }) => {
  const script = await site.open(page); await site.ready(page); script.refuse(() => 'offline'); await context.setOffline(true); await page.reload(); await expect(title(page)).toHaveText('The list did not load'); await expect(page.locator('.problem')).toContainText('You are offline'); expect(await raw(page, site.key)).toBe(JSON.stringify(TOKEN)); script.refuse(null); await context.setOffline(false); await tap(page, 'Try again'); await expect(title(page)).toHaveText('To review'); errors.length = 0;
});
test('when the signal is lost while sending, the form stays, and a second try can’t save it twice', async ({ page, site, errors }) => {
  const script = await site.open(page, 'Fern'); await go(page, 'Add'); await page.locator('#link').fill('246810'); script.refuse(b => b.action === 'add' ? 'offline' : null); await tap(page, 'Send request'); await expect(notice(page)).toContainText('may or may not have saved'); await expect(page.locator('#link')).toHaveValue('246810'); await notice(page).getByRole('button', { name: 'Close' }).click(); script.refuse(null); await tap(page, 'Send request'); await expect(title(page)).toHaveText('My requests'); const sent = script.sent('add'); expect(sent).toHaveLength(2); expect(sent[1].id, 'the same number both times').toBe(sent[0].id); errors.length = 0;
});
test('a new address in config.js arrives without an update, and is kept for later', async ({ page, context, site }) => { await site.open(page); await site.ready(page); site.edit('config.js', /$/, '\nwindow.newer = 1;\n'); await page.reload(); await expect(title(page)).toHaveText('To review'); expect(await page.evaluate(() => window.newer)).toBe(1); await context.setOffline(true); await page.reload(); expect(await page.evaluate(() => window.newer)).toBe(1); });
test('What’s new and About this app work without a signal', async ({ page, context, site }) => { await site.open(page, 'Fern'); await site.ready(page); await context.setOffline(true); for (const name of ['What’s new', 'About this app']) { await more(page, name); await expect(kit(page).locator('h2')).toBeVisible(); await page.keyboard.press('Escape'); } });

test('Chromium says the app can be installed', async ({ page, context, site }) => {
  await site.open(page); await site.ready(page); const tools = await context.newCDPSession(page), { errors, data: text } = await tools.send('Page.getAppManifest'); expect(errors.filter(e => !/^Enctype/.test(e.message)), 'the browser’s note about sharing isn’t a fault: this app shares with GET').toEqual([]); expect(JSON.parse(text).name).toBe('Print List');
  const { installabilityErrors } = await tools.send('Page.getInstallabilityErrors'); expect(installabilityErrors.map(e => e.errorId).filter(id => id !== 'in-incognito')).toEqual([]); // tests always run in a private window
});

test('once signed in, only the private script is asked', async ({ page, site }) => { const asked = []; page.on('request', r => { if (r.url().startsWith('http')) asked.push(r.url()); }); await site.open(page); await site.ready(page); for (const t of ['Approved', 'Queue', 'Calendar', 'Review']) await go(page, t); expect(asked.length).toBeGreaterThan(5); expect([...new Set(asked.filter(u => !new URL(u).pathname.startsWith(`/${FOLDER}/`)))]).toEqual([site.script]); });
