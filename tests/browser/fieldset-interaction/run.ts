import assert from 'node:assert/strict';
import { chromium, type Locator } from 'playwright';
import { createServer } from 'vite';
import { openFixture } from '../fonts';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable' });
try {
  const page = await browser.newPage();
  const open = (example: string) =>
    openFixture(page, new URL('/tests/browser/fieldset-interaction/?' + example, server.resolvedUrls!.local[0]).href);
  const fieldset = page.locator('#host');
  const disable = (value: boolean) =>
    fieldset.evaluate((el: HTMLFieldSetElement, disabled) => {
      el.disabled = disabled;
    }, value);
  const point = async (target: Locator, fraction = 0.5) => {
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    assert(box);
    return [box.x + box.width * fraction, box.y + box.height / 2] as const;
  };

  await open('slider');
  const slider = page.getByRole('slider');
  for (const disabled of [true, false]) {
    await disable(disabled);
    await page.mouse.move(0, 0);
    await page.mouse.move(...(await point(slider)));
    await page.mouse.wheel(0, -100);
    // Wait for Chrome to deliver the compositor's wheel event before checking its result.
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.locator('#amount').textContent(), disabled ? '50' : '51');
    assert.equal(await slider.getAttribute('aria-expanded'), String(!disabled));
  }
  await disable(true);
  await page.mouse.wheel(0, -100);
  await page.mouse.move(0, 0);
  await page.locator('[popover]:popover-open').waitFor({ state: 'hidden' });

  assert.equal(await page.locator('#amount').textContent(), '51');

  await open('slider-field');
  const field = page.getByRole('spinbutton');
  for (const disabled of [true, false]) {
    await disable(disabled);
    const [x, y] = await point(field);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 50, y, { steps: 5 });
    await page.mouse.up();
    assert.equal((await page.locator('#amount').textContent()) === '50', disabled);
  }

  // Re-enabling during the same press must not resume a canceled drag.
  const [x, y] = await point(field);
  await page.mouse.move(x, y);
  await page.mouse.down();
  const beforeDisable = await page.locator('#amount').textContent();
  await disable(true);
  await disable(false);
  await page.mouse.move(x + 80, y, { steps: 5 });
  await page.mouse.up();
  assert.equal(await page.locator('#amount').textContent(), beforeDisable);

  await open('color');
  const plane = page.locator('[data-part="plane"]');
  const value = page.locator('#color');
  for (const disabled of [true, false]) {
    await disable(disabled);
    assert.equal(await plane.isDisabled(), disabled);
    const planePoint = await point(plane, 0.25);
    const beforeClick = await value.textContent();
    await page.mouse.click(...planePoint);
    assert.equal((await value.textContent()) === beforeClick, disabled);
    assert.equal(await plane.evaluate((el) => el === document.activeElement), !disabled);
    for (const act of [() => page.keyboard.press('ArrowUp'), () => page.mouse.wheel(0, -100)]) {
      const before = await value.textContent();
      await act();
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal((await value.textContent()) === before, disabled);
    }
  }

  await open('menus');
  const popup = page.locator('#popup');
  for (const disabled of [true, false]) {
    await disable(disabled);
    await page.mouse.move(...(await point(page.locator('#dropdown'))));
    await page.mouse.down();
    await page.waitForTimeout(220);
    assert.equal(await popup.evaluate((el) => el.matches(':popover-open')), !disabled);
    await page.mouse.up();
    await page.keyboard.press('Escape');
    await page.mouse.click(...(await point(page.locator('#context'))), { button: 'right' });
    assert.equal(await popup.evaluate((el) => el.matches(':popover-open')), !disabled);
    await page.keyboard.press('Escape');
    for (const role of ['menuitem', 'menuitemcheckbox', 'menuitemradio'] as const) {
      const trigger = page.getByRole(role, { name: role });
      await page.mouse.move(...(await point(trigger)));
      assert.equal(await page.locator('[data-submenu]:popover-open').count(), disabled ? 0 : 1);
      await page.mouse.move(0, 0);
      await page.keyboard.press('Escape');
    }
  }

  await open('time');
  const hour = page.locator('[data-part="hour-display"]');
  const face = page.locator('[data-part="clock-face"]');
  for (const disabled of [true, false]) {
    await disable(disabled);
    await page.mouse.click(...(await point(face, 0.83)));
    assert.equal((await hour.textContent())?.trim() === '08', disabled);
  }

  await hour.click();
  for (const moveWhileDisabled of [true, false]) {
    await page.mouse.move(...(await point(face, 0.9)));
    await page.mouse.down();
    assert.equal((await hour.textContent())?.trim(), '03');
    await disable(true);
    if (moveWhileDisabled) await page.mouse.move(...(await point(face, 0.75)));
    await disable(false);
    await page.mouse.move(...(await point(face, 0.1)));
    await page.mouse.up();
    assert.equal((await hour.textContent())?.trim(), moveWhileDisabled ? '03' : '09');
  }

  for (const example of ['select', 'combobox']) {
    await open(example);
    const trigger = page.locator('[data-part="indicator"]');
    const submitted = () =>
      page.locator('#selection-form').evaluate((el) => new FormData(el as HTMLFormElement).get('drink'));
    assert.equal(await submitted(), null);
    await disable(false);
    await trigger.click();
    const tea = page.getByRole('option', { name: 'Tea' });
    await tea.waitFor();
    await disable(true);
    await page.mouse.click(...(await point(tea)));
    assert.equal(await submitted(), null);
    assert.equal(await page.locator('#drink').textContent(), 'coffee');
    await page.keyboard.press('Escape');
    await page.getByRole('listbox').waitFor({ state: 'hidden' });
    await disable(false);
    await trigger.click();
    await tea.click();
    assert.equal(await submitted(), 'tea');
  }
} finally {
  await browser.close();
  await server.close();
}
