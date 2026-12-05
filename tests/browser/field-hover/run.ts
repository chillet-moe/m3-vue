import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium, type Locator } from 'playwright';
import { createServer } from 'vite';
import { openFixture } from '../fonts';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
const browser = await chromium.launch({ ...(existsSync(chrome) ? { executablePath: chrome } : {}), headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 700 } });
  await page.addInitScript('window.__name = fn => fn');
  await openFixture(page, new URL('/tests/browser/field-hover/', server.resolvedUrls!.local[0]).href);
  const appearance = (field: Locator) =>
    field.evaluate(async (root) => {
      await Promise.all(root.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => {})));
      const outline = getComputedStyle(root.querySelector('[data-part="outline"]')!);
      const label = getComputedStyle(root.querySelector('[data-part="label"]')!);
      return { width: outline.borderTopWidth, color: outline.borderTopColor, label: label.color };
    });
  const firstField = page.getByTestId('field-0');
  await firstField.evaluate((el: HTMLElement) => el.style.setProperty('--md-control-outline-color', 'red'));
  assert.equal((await appearance(firstField)).color, 'rgb(255, 0, 0)');
  await firstField.evaluate((el: HTMLElement) => el.style.setProperty('--md-button-outlined-outline-color', 'blue'));
  assert.equal((await appearance(firstField)).color, 'rgb(0, 0, 255)');
  await firstField.evaluate((el: HTMLElement) =>
    el.style.setProperty('--md-outlined-text-field-outline-color', 'green'),
  );
  assert.equal((await appearance(firstField)).color, 'rgb(0, 128, 0)');
  await firstField.evaluate((el: HTMLElement) => {
    el.style.removeProperty('--md-control-outline-color');
    el.style.removeProperty('--md-button-outlined-outline-color');
    el.style.removeProperty('--md-outlined-text-field-outline-color');
  });

  for (const invalid of [false, true]) {
    await page.locator('#invalid').setChecked(invalid);
    for (const index of [0, 1, 2]) {
      const field = page.getByTestId(`field-${index}`);
      const container = field.locator('[data-scope="text-field"] [data-part="container"]');
      const input = field.locator('[data-part="input"]');
      await page.mouse.move(1150, 650);
      const idle = await appearance(field);
      await input.hover();
      const hover = await appearance(field);
      assert.notDeepEqual(hover, idle, `field ${index}: visible hover feedback`);
      for (const part of ['leading', 'trailing']) {
        await field.locator(`[data-scope="text-field"] [data-part="${part}"]`).hover();
        assert.deepEqual(await appearance(field), hover, `field ${index}: ${part} hover`);
      }
      await container.hover({ position: { x: 4, y: 28 } });
      assert.deepEqual(await appearance(field), hover, `field ${index}: container padding hover`);
      await field.locator('[data-scope="text-field"] [data-part="supporting"]').hover();
      assert.deepEqual(await appearance(field), idle, `field ${index}: supporting text excluded`);
      await input.focus();
      const focused = await appearance(field);
      await container.hover({ position: { x: 4, y: 28 } });
      assert.deepEqual(await appearance(field), focused, `field ${index}: focus takes precedence`);
      await input.evaluate((el) => (el as HTMLElement).blur());
    }
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  await cdp.send('DOM.getDocument');

  for (const mode of ['disabled', 'native-disabled', 'enabled']) {
    const disabled = mode !== 'enabled';
    await page.locator('#disabled').setChecked(mode === 'disabled');
    await page.locator('#native-disabled').setChecked(mode === 'native-disabled');
    const actionCursor = disabled ? 'default' : 'pointer';
    for (const index of [1, 2]) {
      const trigger = page.getByTestId(`field-${index}`).locator('[data-part="trigger"]');
      const input = trigger.locator('[data-part="input"]');
      for (const part of ['input', 'container', 'indicator']) {
        const region = trigger.locator(`[data-part="${part}"]`);
        const box = await region.boundingBox();
        assert(box);
        // Hit the first glyph, the left padding, or the center of the arrow.
        const x = box.x + (part === 'indicator' ? box.width / 2 : 4);
        const y = box.y + box.height / 2;
        await page.mouse.move(x, y);
        const cursor = await region.evaluate(
          (el, point) => {
            const hit = document.elementFromPoint(point.x, point.y);
            return hit && el.contains(hit) ? getComputedStyle(hit).cursor : null;
          },
          { x, y },
        );
        if (part !== 'input' || index === 1 || disabled) {
          assert.equal(cursor, part === 'input' && disabled ? 'text' : actionCursor, `${mode}: ${index} ${part}`);
        }
        if (part === 'indicator') {
          await page.mouse.click(x, y);
          assert.equal(await input.getAttribute('aria-expanded'), String(!disabled));
          if (!disabled) await input.press('Escape');
        }
      }
    }
    for (const scope of ['checkbox', 'radio', 'switch']) {
      const root = page.locator(`[data-scope="${scope}"][data-part="root"]`);
      for (const part of ['control', 'label']) {
        const cursor = await root.locator(`[data-part="${part}"]`).evaluate((el) => {
          const box = el.getBoundingClientRect();
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return hit && getComputedStyle(hit).cursor;
        });
        assert.equal(cursor, actionCursor, `${mode}: ${scope} ${part}`);
      }
    }
    const slider = page.getByRole('slider');
    assert.equal(await slider.evaluate((el) => getComputedStyle(el).cursor), actionCursor);
    const box = await slider.boundingBox();
    assert(box);
    // The native thumb lives in the browser's shadow tree, below elementFromPoint's input hit.
    const { backendNodeId } = await cdp.send('DOM.getNodeForLocation', {
      x: Math.floor(box.x + box.width / 2),
      y: Math.floor(box.y + box.height / 2),
      includeUserAgentShadowDOM: true,
    });
    const {
      nodeIds: [nodeId],
    } = await cdp.send('DOM.pushNodesByBackendIdsToFrontend', { backendNodeIds: [backendNodeId] });
    assert(nodeId);
    const { node } = await cdp.send('DOM.describeNode', { nodeId });
    assert(node.attributes?.includes('thumb'));
    const { computedStyle } = await cdp.send('CSS.getComputedStyleForNode', { nodeId });
    assert.equal(computedStyle.find((property) => property.name === 'cursor')?.value, actionCursor, `${mode}: thumb`);
  }

  for (const toggle of ['disabled', 'native-disabled']) {
    await page.locator(`#${toggle}`).check();
    for (const index of [0, 1, 2]) {
      const field = page.getByTestId(`field-${index}`);
      await page.mouse.move(1150, 650);
      const idle = await appearance(field);
      await field.locator('[data-scope="text-field"] [data-part="container"]').hover();
      assert.deepEqual(await appearance(field), idle, `field ${index}: ${toggle} has no hover`);
    }
    await page.locator(`#${toggle}`).uncheck();
  }
  console.log('TextField, Select and Combobox whole-container hover, error, focus and disabled checks passed.');
} finally {
  await browser.close();
  await server.close();
}
