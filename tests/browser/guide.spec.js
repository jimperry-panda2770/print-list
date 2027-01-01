'use strict';
// The Print guide and the walkthrough: who sees them, that the buttons stay put, and that the title fits beside them.
const { test, expect, sheet, kit, tap, settle } = require('./site.js');
const next = page => kit(page).getByRole('button', { name: 'Next', exact: true }), head = page => kit(page).locator('.step h3');
const openGuide = async page => { await page.getByRole('button', { name: 'Help', exact: true }).click(); await kit(page).getByRole('button', { name: 'Print guide', exact: true }).click(); };

test('the admin opens it from Help, goes through every step and ends with Finish, with Next staying put', async ({ page, site }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await site.open(page); await openGuide(page); await expect(head(page)).toHaveText('1. Open search.');
  const places = new Set(), count = await page.evaluate(() => GUIDE.steps.length);
  for (let i = 1; i < count; i++) { places.add(Math.round((await next(page).boundingBox()).y)); await expect(kit(page).locator('.gart').first()).toBeVisible(); await next(page).click(); }
  expect([...places]).toHaveLength(1); await expect(kit(page)).toContainText(`${count} of ${count}`); await kit(page).getByRole('button', { name: 'Finish' }).click(); await expect(kit(page)).toBeHidden();
});
test('it opens from a waiting print, skips to step 5, and can show everything on one page', async ({ page, site }) => {
  await site.open(page); await tap(page, /^Queue/); await page.locator('main li.card.Queued').first().getByRole('button', { name: /^More for / }).click(); await tap(page, /^How to queue a print/); await expect(head(page)).toHaveText('1. Open search.');
  await kit(page).locator('summary').click(); await kit(page).getByRole('button', { name: 'Start a queued print' }).click(); await next(page).click(); await kit(page).getByRole('button', { name: 'skip to step 5' }).click(); await expect(head(page)).toHaveText('5. Tap Start Print.');
  await kit(page).getByRole('button', { name: 'See all on one page' }).click(); await expect(head(page)).toHaveCount(await page.evaluate(() => GUIDE.steps.length));
});
test('a client never gets it', async ({ page, site }) => {
  await site.open(page, 'Fern'); await page.getByRole('button', { name: 'Help', exact: true }).click(); await expect(kit(page)).toBeVisible(); await expect(kit(page)).not.toContainText('Print guide'); await settle(page); await expect(sheet(page)).toHaveCount(0);
});
for (const width of [320, 360, 390]) for (const text of ['normal', 'large', 'xl', 'xxl']) test(`the title and top buttons are on one line, with read aloud, ${width} wide, ${text} words`, async ({ page, site }) => {
  // A phone with its own voice shows read aloud too, which makes the most buttons beside the title.
  await page.addInitScript(() => { window.speechSynthesis.getVoices = () => [{ localService: true, lang: 'en-US', name: 'Made up' }]; });
  await page.setViewportSize({ width, height: 700 }); await site.open(page); await page.evaluate(t => { document.documentElement.dataset.text = t; }, text); await openGuide(page);
  const buttons = kit(page).locator('.bar .round'); await expect(buttons).toHaveCount(4);
  const boxes = await buttons.evaluateAll(l => l.map(b => b.getBoundingClientRect().toJSON()));
  expect(new Set(boxes.map(b => Math.round(b.y))).size, 'one row of buttons').toBe(1);
  const title = await page.locator('#sheet-title').evaluate(e => ({ cut: e.scrollWidth > e.clientWidth + 1, height: e.getBoundingClientRect().height, line: parseFloat(getComputedStyle(e).lineHeight), right: e.getBoundingClientRect().right }));
  expect(title.cut).toBe(false); expect(title.height).toBeLessThan(title.line * 1.5); expect(title.right).toBeLessThanOrEqual(boxes[0].x + 1);
  expect(await page.locator('#ksheet .body').evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true); await expect(next(page)).toBeInViewport({ ratio: 1 });
});
