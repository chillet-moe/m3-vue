import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { openFixture } from '../fonts';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
let browser;
try {
  const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
  browser = await chromium.launch({ ...(existsSync(chrome) ? { executablePath: chrome } : {}), headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1100 } });
  await page.addInitScript('window.__name = (fn) => fn');
  await openFixture(page, new URL('/tests/browser/shapes/', server.resolvedUrls!.local[0]).href);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const targets = [
    ['[data-testid="button"]', '3px'],
    ['[data-testid="icon"]', '3px'],
    ['[data-testid="toggle"]', '3px'],
    ['[data-testid="icon-toggle"]', '3px'],
    ['[data-testid="group"] [data-scope="button"]', '3px'],
    ['[data-testid="field"] [data-part="container"]', '3px'],
    ['[data-testid="otp"] [data-part="input"]', '3px'],
    ['[data-scope="tabs"] [role="tablist"]', '3px'],
    ['[data-scope="tabs"] [role="tab"]', '2px'],
    ['[data-testid="card"]', '4px'],
    ['[data-testid="chip"]', '3px'],
    ['[data-testid="fab"]', '4px'],
    ['[data-testid="fab-menu-item"]', '3px'],
    ['[data-testid="list"]', '2px'],
    ['[data-testid="expressive"]', '2px'],
    ['[data-testid="static-list"]', '2px'],
    ['[data-testid="tree"] [data-part="row"]', '2px'],
    ['[data-testid="drawer"]', '2px'],
    ['[data-testid="section"] [data-part="trigger"]', '2px'],
    ['[data-testid="rail"] [data-part="indicator"]', '2px'],
    ['[data-testid="menu-item"]', '2px'],
    ['[data-testid="menu"] [data-part="container"]', '4px'],
    ['[data-scope="navigation-drawer"][data-part="root"]', '4px'],
    ['[data-scope="navigation-rail"][data-part="root"]', '4px'],
    ['[data-testid="popover"] [data-part="surface"]', '4px'],
    ['[data-testid="dialog"] [data-part="surface"]', '6px'],
    ['[data-testid="snackbar"]', '2px'],
    ['[data-testid="date"] [data-part="surface"]', '6px'],
    ['[data-testid="date"] [data-part="month-switch"]', '3px'],
    ['[data-testid="date"] [data-part="day"]', '2px'],
    ['[data-testid="range"] [data-part="start-selector"]', '3px'],
    ['[data-testid="time"] [data-part="hour-input"]', '3px'],
    ['[data-testid="range"] [data-part="year-switch"]', '3px'],
    ['[data-testid="range"] [data-part="surface"]', '6px'],
    ['[data-testid="time"] [data-part="surface"]', '6px'],
  ] as const;
  const radii = (selector: string, pseudo?: string) =>
    page.locator(selector).evaluateAll(async (els, pseudo) => {
      await Promise.all(els.flatMap((el) => el.getAnimations().map((a) => a.finished.catch(() => {}))));
      return els.map((el) => {
        const css = getComputedStyle(el, pseudo);
        return [
          css.borderTopLeftRadius,
          css.borderTopRightRadius,
          css.borderBottomRightRadius,
          css.borderBottomLeftRadius,
        ];
      });
    }, pseudo);
  const iconToggleSelector = '[data-testid="icon-toggle"]';
  const iconToggle = page.locator(iconToggleSelector);
  const shapePicker = page.getByRole('combobox', { name: 'Shape', exact: true });
  const bottomSheet = '[data-testid="bottom"] [data-part="surface"]';
  const endSheet = '[data-testid="side"]';
  const startSheet = '[data-testid="side-start"]';
  for (const [shape, top, side, detached] of [
    ['minimal', '6px', '6px', '6px'],
    ['sharp', '0px', '0px', '0px'],
    ['square', '28px', '16px', '12px'],
    ['rounded', '28px', '16px', '12px'],
  ] as const) {
    await shapePicker.selectOption(shape);
    assert.deepEqual(
      await radii('[data-testid="slider-field"]'),
      await radii('[data-testid="button"]'),
      `${shape}: SliderField`,
    );
    assert.deepEqual(await radii('[data-testid="slider-local"]'), [Array(4).fill('0px')]);
    assert.deepEqual(await radii(bottomSheet), [[top, top, '0px', '0px']], `${shape}: BottomSheet`);
    assert.deepEqual(await radii(endSheet), [[side, '0px', '0px', side]], `${shape}: SideSheet end`);
    assert.deepEqual(await radii(startSheet), [['0px', side, side, '0px']], `${shape}: SideSheet start`);
    assert.deepEqual(await radii('[data-testid="side-detached"]'), [Array(4).fill(detached)], `${shape}: detached`);
  }

  await shapePicker.selectOption('minimal');
  await page.evaluate(() => (document.documentElement.dir = 'rtl'));
  assert.deepEqual(await radii(endSheet), [['0px', '6px', '6px', '0px']], 'RTL: SideSheet end');
  assert.deepEqual(await radii(startSheet), [['6px', '0px', '0px', '6px']], 'RTL: SideSheet start');
  await page.evaluate(() => document.documentElement.removeAttribute('dir'));

  for (const [root, surface, token] of [
    ['[data-testid="bottom"]', bottomSheet, '--md-sheet-bottom-docked-container-shape'],
    [endSheet, endSheet, '--md-sheet-side-docked-modal-container-shape'],
    [startSheet, startSheet, '--md-sheet-side-docked-modal-container-shape'],
  ] as const) {
    await page.locator(root).evaluate((el, token) => el.style.setProperty(token, '1px 2px 3px 4px'), token);
    assert.deepEqual(await radii(surface), [['1px', '2px', '3px', '4px']], `Explicit shape: ${root}`);
    await page.locator(root).evaluate((el, token) => el.style.removeProperty(token), token);
  }
  await shapePicker.selectOption('rounded');

  assert.deepEqual(await radii('[data-testid="icon"]'), [Array(4).fill('68px')]);
  assert.deepEqual(await radii(iconToggleSelector), [Array(4).fill('28px')]);
  await shapePicker.selectOption('square');
  assert.deepEqual(await radii(iconToggleSelector), [Array(4).fill('48px')]);

  const probes = page.locator('.probes');
  await probes.evaluate((el) => el.style.setProperty('--md-shape-action', '0.875rem'));
  assert.deepEqual(await radii(iconToggleSelector), [Array(4).fill('24px')]);
  await probes.evaluate((el) => el.style.removeProperty('--md-shape-action'));

  await iconToggle.evaluate((el) => {
    el.style.setProperty('--md-icon-button-large-selected-container-shape-square', '19px');
    el.style.setProperty('--md-icon-button-pressed-container-shape', '6px');
  });
  assert.deepEqual(await radii(iconToggleSelector), [Array(4).fill('19px')]);
  // The delegated press can outlive :active. Exercise that state on a checked input.
  await iconToggle.dispatchEvent('pointerdown', { pointerId: 1 });
  assert.deepEqual(await radii(iconToggleSelector), [Array(4).fill('6px')]);
  await iconToggle.evaluate((el) => el.style.setProperty('--md-icon-button-container-shape', '4px'));
  assert.deepEqual(await radii(iconToggleSelector), [Array(4).fill('4px')]);
  await iconToggle.dispatchEvent('pointerup', { pointerId: 1 });
  await iconToggle.evaluate((el) => el.removeAttribute('style'));

  await page.addStyleTag({
    content: `
    .probes { --md-sys-color-primary: #123456; --md-sys-color-on-secondary-container: #345678; }
  `,
  });
  const iconColor = (id: string) =>
    page.getByTestId(id).evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((a) => a.finished));
      return getComputedStyle(el).color;
    });
  assert.equal(await iconColor('icon-toggle'), 'rgb(18, 52, 86)');
  const tonal = page.getByTestId('tonal-toggle');
  await tonal.hover();
  assert.equal(await iconColor('tonal-toggle'), 'rgb(52, 86, 120)');
  await page.mouse.down();
  assert.equal(await iconColor('tonal-toggle'), 'rgb(52, 86, 120)');
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await iconToggle.locator('input').focus();
  await page.keyboard.press('Tab');
  assert(await tonal.locator('input').evaluate((el) => el.matches(':focus-visible')));
  assert.equal(await iconColor('tonal-toggle'), 'rgb(52, 86, 120)');

  for (const [shape, radius] of [
    ['minimal', '2px'],
    ['sharp', '0px'],
  ] as const) {
    await shapePicker.selectOption(shape);
    for (const [target, minimalRadius] of targets) {
      assert(await page.locator(target).count(), `Missing probe: ${target}`);
      for (const corners of await radii(target))
        assert.deepEqual(corners, Array(4).fill(shape === 'minimal' ? minimalRadius : radius), `${shape}: ${target}`);
    }
    const checkbox = '[data-testid="checkbox"] [data-part="control"]';
    for (const corners of await radii(checkbox, '::before'))
      assert.deepEqual(corners, Array(4).fill(radius), `${shape}: checkbox`);
    for (const id of ['list', 'expressive']) {
      for (const corners of await radii(`[data-testid="${id}"]`, '::before'))
        assert.deepEqual(corners, Array(4).fill(radius), `${shape}: ${id} indicator`);
    }
    assert.deepEqual((await radii('[data-testid="token"]'))[0], Array(4).fill('7px'));
    const groupToken = await radii('[data-testid="group-token"] [data-scope="button"]');
    assert.equal(groupToken[0]![1], '7px');
    assert.notEqual((await radii('[data-testid="local"]'))[0]![0], radius);
    assert.equal((await radii('[data-testid="fab-menu-local"]'))[0]![0], '28px');
    assert.equal((await radii('[data-testid="local-tree"] [data-part="row"]'))[0]![0], '4px');
    for (const id of ['button', 'icon', 'toggle', 'icon-toggle', 'expressive', 'fixed']) {
      const el = page.getByTestId(id);
      await el.scrollIntoViewIfNeeded();
      const box = await el.boundingBox();
      assert(box);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForFunction(
        ({ id, expected }) =>
          document.querySelector(`[data-testid="${id}"]`)?.getAttribute('data-pressed') === expected,
        { id, expected: id === 'fixed' ? 'false' : 'true' },
      );
      for (const corners of await radii(`[data-testid="${id}"]`))
        assert.deepEqual(
          corners,
          Array(4).fill(shape === 'minimal' ? (id === 'fixed' ? '3px' : '2px') : radius),
          `pressed ${shape}: ${id}`,
        );
      await page.mouse.up();
    }
    // Every position and selection state in a connected group respects the mode.
    for (const group of ['group', 'group-fixed']) {
      const members = page.getByTestId(group).locator('[data-scope="button"]');
      for (const el of await members.all()) {
        await el.scrollIntoViewIfNeeded();
        const box = await el.boundingBox();
        assert(box);
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await el.evaluate(async (el) => {
          await Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {})));
        });
        const corners = await el.evaluate((el) => {
          const s = getComputedStyle(el);
          return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomLeftRadius, s.borderBottomRightRadius];
        });
        assert.deepEqual(
          corners,
          Array(4).fill(shape === 'minimal' ? (group === 'group-fixed' ? '3px' : '2px') : '0px'),
        );
        await page.mouse.up();
      }
    }
  }

  const middle = '[data-testid="group"] [data-scope="button"]:nth-child(2)';
  await page.locator(middle).evaluate((el) => {
    const style = (el as HTMLElement).style;
    style.setProperty('--md-button-group-connected-inner-corner-corner-size', '5px 6px');
    style.setProperty('--md-button-group-connected-pressed-inner-corner-corner-size', '11px');
  });
  await page.locator(middle).hover();
  await page.mouse.down();
  assert.deepEqual(
    await radii(middle),
    [Array(4).fill('11px')],
    'Native press uses the middle button’s pressed radius token',
  );
  await page.mouse.up();

  console.log(
    'Shape modes: surfaces, rows, local overrides, tokens, selected states, press morph and connected groups passed.',
  );
} finally {
  await browser?.close();
  await server.close();
}
