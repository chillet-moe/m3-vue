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
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sliderSurface = page.locator('section[data-size="medium"] [data-scope="slider-field"]');
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    const screenshot = await sliderSurface.screenshot();
    const [filled, empty] = await page.evaluate(async (base64) => {
      const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
      const image = await createImageBitmap(blob);
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
      context.drawImage(image, 0, 0);
      // The fixture is 42% filled. Sample the straight top border on either side.
      return [0.25, 0.75].map((x) => [...context.getImageData(Math.floor(image.width * x), 0, 1, 1).data]);
    }, screenshot.toString('base64'));
    assert.notDeepEqual(filled, empty, `Value fill must tint the border in ${scheme} mode`);
  }
  for (const row of await page.locator('section[data-size]').all()) {
    const borders = () =>
      row
        .locator(
          '[data-part="root"]:is([data-scope="button"], [data-scope="icon-button"], [data-scope="slider-field"])',
        )
        .evaluateAll(async (items) => {
          await Promise.all(items.flatMap((el) => el.getAnimations().map((animation) => animation.finished)));
          return items.map((el) => getComputedStyle(el).borderTop);
        });
    const [icon, button, field] = await borders();
    assert.equal(icon, button);
    assert.equal(field, button);
    await row.evaluate((el) => {
      el.style.setProperty(`--md-control-outline-width-${el.dataset.size}`, '3px');
      el.style.setProperty('--md-control-outline-color', 'red');
      const size = el.dataset.size === 'extra-small' ? 'xsmall' : el.dataset.size;
      el.style.setProperty(`--md-button-${size}-container-shape-square`, '7px');
    });
    assert.deepEqual(await borders(), Array(3).fill('3px solid rgb(255, 0, 0)'));
    const text = row.locator('[data-scope="text-field"]').first();
    assert.equal(
      await text.locator('[data-part="container"]').evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
      '7px',
    );
    assert.equal(
      await text.locator('[data-part="outline"]').evaluate((el) => getComputedStyle(el).borderTopWidth),
      '3px',
    );
    await row.evaluate((el) => el.removeAttribute('style'));
  }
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
        const trigger = select.getByRole('combobox');
        await trigger.click();
        const listboxId = await trigger.getAttribute('aria-controls');
        await page.locator(`[id="${listboxId}"]`).getByRole('option', { name: 'mm', exact: true }).click();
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
