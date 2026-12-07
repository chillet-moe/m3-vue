import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { openFixture } from '../fonts';
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable' });
try {
  const page = await browser.newPage();
  const url = new URL('/tests/browser/field-labels/', server.resolvedUrls!.local[0]).href;
  await openFixture(page, url);
  const tip = page.locator('[role="tooltip"]:popover-open');
  const defaultField = page.getByRole('textbox', { name: 'Hidden 0', exact: true });
  await defaultField.focus();
  assert.equal(await tip.count(), 0, 'External labels have no tooltip by default');
  await openFixture(page, `${url}?tooltips`);

  const expectTooltip = async (name: string) => {
    await tip.waitFor({ state: 'visible' });
    assert.equal(await tip.textContent(), name);
  };
  for (let index = 0; index < 3; index++) {
    const role = index === 0 ? 'textbox' : 'combobox';
    const native = page.getByRole(role, { name: `Native ${index}`, exact: true });
    await page.locator(`label[for="native-${index}"]`).click();
    assert(await native.evaluate((el) => el === document.activeElement));
    assert.equal(await tip.count(), 0, 'A native label alone supplies no tooltip text');
    await page.keyboard.press('Escape');
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    const custom = page.getByRole(role, { name: `Custom ${index}`, exact: true });
    assert(await custom.evaluate((el) => el === document.activeElement));
    await expectTooltip('Fallback');
    await page.keyboard.press('Escape');
    await tip.waitFor({ state: 'detached' });
    const hidden = page.getByRole(role, { name: `Hidden ${index}`, exact: true });
    assert.equal(await hidden.count(), 1);
    const root = hidden.locator('xpath=ancestor::*[@data-scope="text-field" and @data-part="root"]');
    assert.equal(await root.locator('label, legend').count(), 0);
    assert.equal(await root.evaluate((el) => getComputedStyle(el).marginBlockStart), '0px');
    await hidden.hover();
    await expectTooltip(`Hidden ${index}`);
    if (role === 'combobox') {
      const menuId = await hidden.getAttribute('aria-controls');
      assert(menuId);
      const listbox = page.getByRole('listbox', { name: `Hidden ${index}`, exact: true });
      assert.equal(await hidden.getAttribute('aria-haspopup'), 'listbox');
      assert.equal(await hidden.getAttribute('aria-expanded'), 'false');

      await hidden.press('ArrowDown');
      await listbox.waitFor({ state: 'visible' });
      assert.equal(await listbox.getAttribute('id'), menuId);
      assert.equal(await hidden.getAttribute('aria-expanded'), 'true');
      await page.mouse.move(0, 0);
      await hidden.hover();
      await page.waitForTimeout(150);
      assert.equal(await tip.count(), 0);
      await hidden.press('ArrowDown');
      const cm = listbox.getByRole('option', { name: 'cm', exact: true });
      assert.equal(await hidden.getAttribute('aria-activedescendant'), await cm.getAttribute('id'));
      await hidden.press('Escape');
      await listbox.waitFor({ state: 'hidden' });
      assert.equal(await hidden.inputValue(), 'mm');
      assert(await hidden.evaluate((el) => el === document.activeElement));

      await hidden.click();
      await listbox.waitFor({ state: 'visible' });
      if (index === 2) {
        await hidden.fill('cm');
        await listbox.getByRole('option', { name: 'mm', exact: true }).waitFor({ state: 'hidden' });
        await hidden.press('Enter');
      } else {
        await cm.click();
      }
      await listbox.waitFor({ state: 'hidden' });
      assert.equal(await hidden.inputValue(), 'cm');
      assert.equal(await hidden.getAttribute('aria-controls'), menuId);
      assert.equal(await hidden.getAttribute('aria-expanded'), 'false');
    } else {
      // Moving the pointer away must preserve a tooltip still held open by keyboard focus.
      await custom.focus();
      await page.keyboard.press('Tab');
      await page.mouse.move(0, 0);
      await page.waitForTimeout(150);
      await expectTooltip(`Hidden ${index}`);
      await page.keyboard.press('Escape');
    }
    for (const name of [`Floating ${index}`, `Opt out ${index}`]) {
      await page.getByRole(role, { name, exact: true }).focus();
      assert.equal(await tip.count(), 0);
    }
  }
  const toolbarUnit = page.getByRole('textbox', { name: 'Toolbar unit', exact: true });
  await toolbarUnit.focus();
  assert.equal(await tip.count(), 0);
  await page.keyboard.press('Tab');
  await expectTooltip('Local unit');
  const localField = page.getByRole('textbox', { name: 'Local unit' });
  const container = localField.locator('xpath=ancestor::*[@data-part="container"]');
  for (const dir of ['ltr', 'rtl']) {
    await localField.press('Escape');
    await tip.waitFor({ state: 'detached' });
    await localField.blur();
    await container.evaluate((el, dir) => el.setAttribute('dir', dir), dir);
    await localField.focus();
    await expectTooltip('Local unit');
    const fieldBounds = await container.boundingBox();
    const tipBounds = await tip.boundingBox();
    assert(fieldBounds && tipBounds);
    const edge = (box: typeof fieldBounds) => (dir === 'rtl' ? box.x + box.width : box.x);
    assert(Math.abs(edge(fieldBounds) - edge(tipBounds)) < 1, `Label tooltip aligns with the ${dir} start edge`);
  }
  await page.getByRole('button', { name: 'Toggle toolbar tooltips' }).click();
  await page.keyboard.press('Tab');
  await expectTooltip('Toolbar unit');

  await page.getByRole('button', { name: 'Toggle labels' }).click();
  for (let index = 0; index < 3; index++) {
    const control = page.getByRole(index === 0 ? 'textbox' : 'combobox', { name: `Hidden ${index}`, exact: true });
    assert.equal(await control.getAttribute('aria-label'), null);
    const root = control.locator('xpath=ancestor::*[@data-scope="text-field" and @data-part="root"]');
    assert.equal(await root.locator('legend').textContent(), `Hidden ${index}`);
  }
  console.log(
    'Field labels: names, tooltip inheritance and overrides, hover, focus, Escape and dropdown interaction passed',
  );
} finally {
  await browser.close();
  await server.close();
}
