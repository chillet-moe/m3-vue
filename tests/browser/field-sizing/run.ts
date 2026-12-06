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
      const metrics = await page.locator('section[data-size="small"]').evaluate((root) => ({
        button: root.querySelector('[data-scope="button"][data-part="root"]')!.getBoundingClientRect().height,
        fields: [...root.querySelectorAll('[data-scope="text-field"] [data-part="container"]')].map((el) => {
          const input = el.querySelector('input')!;
          const rect = el.getBoundingClientRect();
          return {
            height: rect.height,
            contentFits: input.getBoundingClientRect().height <= rect.height,
          };
        }),
      }));
      for (const field of metrics.fields) {
        assert(field.contentFits);
        if (density >= -2)
          assert(Math.abs(field.height - metrics.button) < 0.1, 'Small fields and Button align at ordinary densities');
      }
    }
  }
  console.log('Field sizing: typography roles, shared action heights and content floors passed');
} finally {
  await browser.close();
  await server.close();
}
