import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { openFixture } from '../fonts';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable' });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
  for (const name of ['State', 'Search']) {
    await openFixture(page, new URL('/tests/browser/select-filter/', server.resolvedUrls!.local[0]).href);
    const input = page.getByRole('combobox', { name, exact: true });
    const menu = page.getByRole('listbox', { name, exact: true });
    const options = menu.getByRole('option');
    const selectedText = () =>
      input.evaluate((el: HTMLInputElement) => el.value.slice(el.selectionStart!, el.selectionEnd!));

    await input.click();
    await options.getByText('California').click();
    await input.click();
    assert.equal(await selectedText(), 'California');
    await page.evaluate(() => navigator.clipboard.writeText('seed'));
    await input.press('ControlOrMeta+c');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'California');
    assert.equal(await options.count(), 2);
    await input.click();
    assert.equal(await selectedText(), '');
    await input.press('ControlOrMeta+a');
    assert.equal(await selectedText(), 'California');
    assert.equal(await page.locator('output').textContent(), '[]');

    await input.press('Backspace');
    assert.equal(await input.inputValue(), '');
    assert.equal(await options.count(), 2);
    await input.pressSequentially('New');
    await page.getByRole('option', { name: 'California' }).waitFor({ state: 'hidden' });
    assert.equal(await options.count(), 1);
    assert.equal(await page.getByRole('option', { name: 'New York' }).count(), 1);
    assert.equal(await page.locator('output').textContent(), '["N","Ne","New"]');
    // Hold an owned animation so Playwright always reopens during the pending exit.
    const exit = await menu.evaluateHandle((el) => {
      const animation = el.animate([{}, {}], 1000);
      animation.pause();
      return animation;
    });
    await input.press('Escape');
    assert.equal(await input.inputValue(), 'California');
    await input.click();
    await exit.evaluate((animation) => animation.cancel());
    const selected = menu.getByRole('option', { name: 'California', selected: true });
    const selectedId = await selected.getAttribute('id');
    assert.ok(selectedId);
    assert.equal(await input.getAttribute('aria-activedescendant'), selectedId);
    await input.press('Enter');
    assert.equal(await input.getAttribute('aria-expanded'), 'false');
    assert.equal(await input.inputValue(), 'California');

    await input.click();
    assert.equal(await selectedText(), 'California', name + ' reopened after Enter');
    await input.pressSequentially('York');
    assert.equal(await input.inputValue(), 'York');
    await input.press('Tab');
    assert.equal(await input.inputValue(), 'California');
    await input.click();
    await page.keyboard.insertText('California');
    await page.getByRole('option', { name: 'New York' }).waitFor({ state: 'hidden' });
    assert.equal(await options.count(), 1);
    await input.press('Escape');
  }

  const multiple = page.getByRole('combobox', { name: 'Multiple' });
  assert.equal(await multiple.inputValue(), 'California');
  await multiple.click();
  assert.equal(await multiple.inputValue(), '');
  assert.equal(await page.getByRole('listbox', { name: 'Multiple' }).getByRole('option').count(), 2);
} finally {
  await browser.close();
  await server.close();
}
