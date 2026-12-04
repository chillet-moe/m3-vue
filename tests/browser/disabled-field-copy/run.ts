import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { openFixture } from '../fonts';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable' });
try {
  const page = await browser.newPage();
  await openFixture(page, new URL('/tests/browser/disabled-field-copy/', server.resolvedUrls!.local[0]).href);
  const destination = page.getByLabel('Paste here');
  await page.getByRole('button', { name: 'Start' }).focus();
  await page.keyboard.press('Tab');
  assert(await destination.evaluate((el) => el === document.activeElement));
  assert.deepEqual(await page.locator('form').evaluate((el) => [...new FormData(el).keys()]), []);

  for (const [label, expected] of Object.entries({
    Order: 'ORD-42',
    Notes: 'First line\nSecond line',
    Amount: '12.5',
    Color: '#00FF00',
    Drink: 'Coffee',
    Search: 'Coffee',
    Date: '2026-12-04',
  })) {
    const control = page.getByLabel(label, { exact: true }).and(page.locator('input, textarea'));
    assert(await control.isDisabled());
    assert.equal(await control.evaluate((el) => getComputedStyle(el).cursor), 'text');
    const box = await control.boundingBox();
    assert(box);
    const lineHeight = await control.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
    // Seed a distinct clipboard value so a failed copy cannot reuse the previous field's label.
    await destination.fill('seed');
    await destination.press('ControlOrMeta+a');
    await destination.press('ControlOrMeta+c');
    await page.mouse.move(box.x + 1, box.y + lineHeight / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 120, box.y + lineHeight * (label === 'Notes' ? 1.5 : 0.5), { steps: 12 });
    await page.mouse.up();
    await page.keyboard.press('ControlOrMeta+c');
    await destination.fill('');
    await destination.press('ControlOrMeta+v');
    assert.equal(await destination.inputValue(), expected, label);
    assert.equal(await page.locator(':popover-open, dialog[open]').count(), 0);
  }
} finally {
  await browser.close();
  await server.close();
}
