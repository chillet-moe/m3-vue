import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { typographyPresets } from '../../../src/theme/presets';
import { openFixture } from '../fonts';
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable' });
try {
  const page = await browser.newPage();
  await page.addInitScript('window.__name = fn => fn');
  await openFixture(page, new URL('/tests/browser/field-sizing/', server.resolvedUrls!.local[0]).href);
  for (const preset of ['default', 'compact'] as const) {
    await page.locator('main').evaluate((el, tokens) => {
      for (const [key, value] of Object.entries(tokens)) el.style.setProperty(key, value);
    }, typographyPresets[preset]);
    for (const density of [0, -2, -4, -99, 2]) {
      await page.locator('main').evaluate((el, value) => el.style.setProperty('--md-density', String(value)), density);
      const fieldSizes = await page.locator('section[data-size]').evaluateAll((sections) =>
        sections.map((section) => {
          const slider = section.querySelector<HTMLElement>('[data-scope="slider-field"]')!;
          const text = section.querySelector<HTMLElement>('[data-scope="text-field"] [data-part="container"]')!;
          const input = text.querySelector('input')!;
          return {
            size: section.getAttribute('data-size'),
            slider: [slider.getBoundingClientRect().height, getComputedStyle(slider).fontSize],
            text: [text.getBoundingClientRect().height, getComputedStyle(input).fontSize],
          };
        }),
      );
      for (const { size, slider, text } of fieldSizes) {
        assert.deepEqual(slider, text, `SliderField and TextField must align: ${preset}, ${density}, ${size}`);
      }
      for (const row of await page.locator('section[data-size]').all()) {
        const surfaces = row.locator(
          '[data-part="root"]:is([data-scope="button"], [data-scope="icon-button"], [data-scope="chip"], [data-scope="slider-field"]), [data-scope="text-field"] [data-part="container"]',
        );
        const heights = () => surfaces.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().height));
        const before = await heights();
        assert.equal(before.length, 7);
        const size = await row.getAttribute('data-size');
        for (const height of before) {
          assert(Math.abs(height - before[0]!) < 0.1, JSON.stringify({ preset, density, size, before }));
        }
        await row.locator('[data-scope="chip"][data-part="root"]').click();
        const select = row.locator('[data-scope="select"][data-part="root"]').first();
        await select.locator('[data-part="clear-button"]').click();
        assert.equal(await select.locator('[data-part="clear-button"]').count(), 0);
        assert.deepEqual(await heights(), before);
        await select.getByRole('combobox').click();
        await page.getByRole('option', { name: 'mm', exact: true }).click();
        assert.deepEqual(await heights(), before);
        assert(
          await row
            .locator('[data-scope="text-field"] [data-part="container"]')
            .evaluateAll((items) =>
              items.every(
                (item) =>
                  item.querySelector('input')!.getBoundingClientRect().height <= item.getBoundingClientRect().height,
              ),
            ),
        );
      }
    }
  }
  // A custom label role can exceed the medium field's body and title roles.
  await page
    .locator('main')
    .evaluate((el) => el.style.setProperty('--md-sys-typescale-label-large-line-height', '64px'));
  const medium = page.locator('section[data-size="medium"]');
  const chipHeight = await medium.locator('[data-scope="chip"]').evaluate((el) => el.getBoundingClientRect().height);
  const fieldHeight = await medium
    .locator('[data-scope="text-field"] [data-part="container"]')
    .first()
    .evaluate((el) => el.getBoundingClientRect().height);
  assert(chipHeight >= 64);
  assert.equal(chipHeight, fieldHeight);
  console.log('Field sizing: typography roles, shared action heights and content floors passed');
} finally {
  await browser.close();
  await server.close();
}
