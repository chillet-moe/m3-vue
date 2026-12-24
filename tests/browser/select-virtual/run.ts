import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { openFixture } from '../fonts';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
const browser = await chromium.launch({
  ...(existsSync(chrome) ? { executablePath: chrome } : {}),
  headless: true,
  // Exercise visible, space-taking native scrollbars rather than hiding them in screenshots.
  ignoreDefaultArgs: ['--hide-scrollbars'],
  args: ['--disable-features=OverlayScrollbar,FluentOverlayScrollbar'],
});
const output = '.tmp/select-virtual';
mkdirSync(output, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 1000 } });
  await page.addInitScript('window.__name = (fn) => fn');
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openFixture(page, new URL('/tests/browser/select-virtual/', server.resolvedUrls!.local[0]).href);
  const long = page.getByRole('combobox', { name: 'Long list' });
  const longMenu = page.locator(`[id="${await long.getAttribute('aria-controls')}"]`);
  const longRows = longMenu.locator('[role=option]');
  assert.equal(await longRows.count(), 0);
  await long.click();
  await longRows.first().waitFor();
  assert((await longRows.count()) < 200);
  const scrollport = longMenu.locator('[data-part=scrollport]');
  await scrollport.evaluate((el) => (el.scrollTop = el.scrollHeight / 2));
  await longMenu.locator('[aria-posinset="101"]').waitFor();
  assert.equal(await longMenu.locator('[aria-posinset="1"]').count(), 0, 'rows above the window unmount');
  assert.equal(await long.getAttribute('aria-activedescendant'), null);
  await scrollport.evaluate((el) => (el.scrollTop = el.scrollHeight));
  const last = longMenu.locator('[aria-posinset="200"]');
  await last.waitFor();
  assert(
    await scrollport.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop <= 1),
    'Revealing supporting text must keep the list at the bottom',
  );
  await long.press('Escape');
  await longRows.first().waitFor({ state: 'detached' });

  await long.click();
  await longRows.first().waitFor();
  assert.equal(await last.count(), 0);
  await long.press('End');
  await last.waitFor();
  assert.equal(await long.getAttribute('aria-activedescendant'), await last.getAttribute('id'));
  assert(
    await last.evaluate((el) => {
      const viewport = el.closest('[data-part=scrollport]')!.getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return bounds.top >= viewport.top && bounds.bottom <= viewport.bottom + 1;
    }),
  );
  await long.press('Escape');
  await longRows.first().waitFor({ state: 'detached' });

  const windowed = page.getByRole('combobox', { name: 'Windowed' });
  const windowedMenu = page.getByRole('listbox', { name: 'Windowed' });
  await windowed.click();
  await windowedMenu.getByRole('option').first().waitFor();
  assert((await windowedMenu.getByRole('option').count()) < 30, 'virtual forces windowing for short lists');
  await windowed.press('End');
  const destination = windowedMenu.locator('[aria-posinset="30"]');
  await destination.waitFor();
  assert.equal(await destination.locator('[data-marker]').textContent(), '29');
  assert.equal(await destination.locator('[data-suffix]').textContent(), 'Option 29');
  await windowed.fill('no such option');
  await windowedMenu.locator('[data-part="empty"]').waitFor();
  assert.equal(await windowed.getAttribute('aria-activedescendant'), null);
  await windowed.fill('Option 2');
  const firstMatch = windowedMenu.locator('[aria-posinset="1"]');
  await firstMatch.waitFor();
  assert.equal(await firstMatch.getAttribute('aria-setsize'), '11');
  assert.equal(await windowed.getAttribute('aria-activedescendant'), await firstMatch.getAttribute('id'));
  await windowed.press('Escape');

  const full = page.getByRole('combobox', { name: 'Full list' });
  await full.click();
  assert.equal(await page.getByRole('listbox', { name: 'Full list' }).getByRole('option').count(), 200);
  await full.press('Escape');

  const coffee = page.getByRole('combobox', { name: 'Coffee', exact: true });
  await coffee.click();
  // Sample actual rendering across frames, including the opening transform and scroll geometry.
  const frames = await page.evaluate(async () => {
    const menu = document.querySelector<HTMLElement>('.m3-select-menu:popover-open')!;
    const surface = menu.querySelector<HTMLElement>('[data-part="surface"]')!;
    const container = menu.querySelector<HTMLElement>('[data-part="scrollport"]')!;
    const frames = [];
    for (let i = 0; i < 24; i++) {
      const style = getComputedStyle(surface);
      frames.push({
        transform: style.transform,
        origin: style.transformOrigin,
        overflowX: container.scrollWidth - container.clientWidth,
        overflowY: container.scrollHeight - container.clientHeight,
      });
      await new Promise(requestAnimationFrame);
    }
    return frames;
  });
  writeFileSync(`${output}/opening-frames.json`, JSON.stringify(frames, null, 2));
  assert(
    frames.some((frame) => frame.transform !== 'matrix(1, 0, 0, 1, 0, 0)'),
    'opening motion is exercised',
  );
  assert(
    frames.every((frame) => frame.overflowX <= 1),
    'no horizontal scrollbar during opening',
  );
  const listbox = page.getByRole('listbox', { name: 'Coffee', exact: true });
  const rows = listbox.getByRole('option');
  const shape = await rows.evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      return {
        height: element.getBoundingClientRect().height,
        top: style.borderTopLeftRadius,
        bottom: style.borderBottomLeftRadius,
      };
    }),
  );
  assert.notEqual(shape[0]!.top, shape[1]!.top, 'first upper corners');
  assert.notEqual(shape.at(-1)!.bottom, shape[1]!.bottom, 'last lower corners');
  assert(shape.every((row) => row.height >= 48));
  assert.equal(
    await rows.first().evaluate((el) => getComputedStyle(el).outlineStyle),
    'none',
    'pointer opening has no keyboard outline',
  );
  await coffee.press('ArrowDown');
  assert.equal(await coffee.evaluate((el) => el === el.ownerDocument.activeElement), true);
  const coffeeDescendant = await coffee.getAttribute('aria-activedescendant');
  assert(coffeeDescendant);
  await listbox.locator(`[id="${coffeeDescendant}"] > .m3-focus-ring:popover-open`).waitFor();
  assert.equal(await rows.nth(0).getAttribute('aria-selected'), 'true');
  assert.equal(await rows.first().evaluate((el) => getComputedStyle(el, '::before').animationName), 'none');
  await coffee.press('Enter');
  assert.equal(await rows.nth(1).getAttribute('aria-selected'), 'true');
  const animation = await rows.nth(1).evaluate((el) => ({
    selected: getComputedStyle(el, '::before').animationName,
    leading: getComputedStyle(el.querySelector('[data-part="leading"]')!).animationName,
    ripple: Boolean(el.querySelector('.ripple')),
  }));
  assert.equal(animation.selected, 'm3-menu-item-select');
  assert.equal(animation.leading, 'm3-menu-item-leading-select');
  assert(animation.ripple);
  await coffee.press('Escape');
  await page.waitForFunction(() => document.querySelector('#closed')?.textContent === '1');

  const layer = page.getByRole('combobox', { name: 'Layer', exact: true });
  await layer.click();
  await layer.press('End');
  const virtual = page.getByRole('listbox', { name: 'Layer', exact: true });
  await virtual.getByRole('option', { name: 'Layer 9999', exact: true }).waitFor();
  assert((await virtual.getByRole('option').count()) < 40, 'windowed rendering');
  const descendant = await layer.getAttribute('aria-activedescendant');
  assert(descendant);
  assert.equal(await page.locator(`[id="${descendant}"]`).getAttribute('aria-posinset'), '10000');
  await virtual.locator(`[id="${descendant}"] > .m3-focus-ring:popover-open`).waitFor();
  await layer.press('Enter');
  assert.equal(await layer.inputValue(), 'Layer 9999');
  await layer.click();
  await layer.press('Home');
  await virtual.getByRole('option', { name: 'Layer 1', exact: true }).waitFor();
  await layer.press('End');
  const remounted = virtual.getByRole('option', { name: 'Layer 9999', exact: true });
  await remounted.waitFor();
  assert.equal(await remounted.evaluate((el) => getComputedStyle(el, '::before').animationName), 'none');
  await remounted.locator('> .m3-focus-ring:popover-open').waitFor();
  await layer.press('Tab');
  assert.deepEqual(
    await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      const visibleRings = Array.from(document.querySelectorAll('.m3-focus-ring:popover-open')).filter(
        (ring) => getComputedStyle(ring).visibility === 'visible',
      );
      return visibleRings.map((ring) => ({
        part: ring.parentElement?.getAttribute('data-part'),
        hasFocus: ring.parentElement === document.activeElement,
        animations: ring.getAnimations().length,
      }));
    }),
    [{ part: 'clear-button', hasFocus: true, animations: 0 }],
    'Tab hands the ring from the active option to the clear button without overlap.',
  );

  const find = page.getByRole('combobox', { name: 'Find layers', exact: true });
  await find.fill('Layer 999');
  const filtered = page.getByRole('listbox', { name: 'Find layers', exact: true });
  await filtered.getByRole('option').first().waitFor();
  await find.press('End');
  await find.press('Enter');
  assert.equal(
    await filtered
      .getByRole('option', { name: 'Layer 9999', exact: true })
      .evaluate((el) => getComputedStyle(el, '::before').animationName),
    'm3-menu-item-select',
  );
  assert.equal(await find.evaluate((el) => el === el.ownerDocument.activeElement), true);
  await find.press('Escape');

  const search = page.getByRole('combobox', { name: 'Find coffee', exact: true });
  await search.fill('Cold');
  await page
    .getByRole('listbox', { name: 'Find coffee' })
    .getByRole('option', { name: /Cold brew/ })
    .waitFor();
  await search.fill('');
  await search.press('Escape');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await coffee.click();
  const reduced = await rows.first().evaluate((el) => getComputedStyle(el, '::before').animationDuration);
  assert.equal(reduced, '0s');
  assert.equal(
    await listbox.locator('[data-part=surface]').evaluate((el) => getComputedStyle(el).transitionDuration),
    '0s',
  );
  await rows.first().click();
  assert.equal(await rows.first().evaluate((el) => getComputedStyle(el, '::before').transitionDuration), '0s');
  await page.screenshot({ path: `${output}/select.png` });
  await coffee.press('Escape');
  await page.locator('#show-checks').uncheck();
  const unit = page.getByRole('combobox', { name: 'Coordinate unit' });
  await unit.click();
  const unitLabels = page.getByRole('listbox', { name: 'Coordinate unit' }).locator('[data-part="content"]');
  assert.deepEqual(await unitLabels.allTextContents(), ['mm', 'mil', 'inch']);
  for (const label of await unitLabels.all()) {
    assert(await label.evaluate((el) => el.scrollWidth <= el.clientWidth), 'Short unit labels fit the narrow menu');
  }
  await unit.press('Escape');
  await coffee.click();
  assert.equal(await listbox.locator('[data-part="option-check"]').count(), 0);
  const leading = rows.nth(1).locator('[data-part="option-icon"]');
  assert.equal(await leading.evaluate((el) => getComputedStyle(el).opacity), '1');
  assert.equal(
    await rows
      .nth(1)
      .locator('[data-part="content"]')
      .evaluate((el) => getComputedStyle(el).transform),
    'none',
  );
  await coffee.press('Escape');
  await find.fill('Layer 1');
  await find.press('Home');
  const plain = page
    .getByRole('listbox', { name: 'Find layers', exact: true })
    .getByRole('option', { name: 'Layer 1', exact: true });
  await plain.waitFor();
  assert.equal(await plain.locator('[data-part="leading"]').count(), 0);
  assert.equal(await plain.locator('[data-part="content"]').evaluate((el) => getComputedStyle(el).transform), 'none');
  await find.press('Enter');
  assert.equal(await plain.locator('[data-part="content"]').evaluate((el) => getComputedStyle(el).transform), 'none');
  await find.press('Escape');
  await page.locator('#show-checks').check();
  await coffee.click();
  assert((await listbox.locator('[data-part="option-check"]').count()) > 0);
  await coffee.press('Escape');
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'no-preference' });
    for (const name of ['Long list', 'Layer']) {
      const input = page.getByRole('combobox', { name, exact: true });
      const opening = await input.evaluateHandle((trigger) => {
        const menu = document.getElementById(trigger.getAttribute('aria-controls')!)!;
        async function sampleOpening() {
          const element = menu.querySelector<HTMLElement>('[data-part="scrollport"]')!;
          const surface = element.closest<HTMLElement>('[data-part="surface"]')!;
          const samples = [];
          for (let i = 0; i < 24; i++) {
            await new Promise(requestAnimationFrame);
            const style = getComputedStyle(element);
            samples.push({
              transform: getComputedStyle(surface).transform,

              overflowX: element.scrollWidth - element.clientWidth,
              gutter:
                element.offsetWidth -
                element.clientWidth -
                parseFloat(style.borderLeftWidth) -
                parseFloat(style.borderRightWidth),
              scrollbar: style.scrollbarColor,
              background: getComputedStyle(menu.querySelector('[data-part="container"]')!).backgroundColor,
              width: style.scrollbarWidth,
            });
          }
          return samples;
        }
        return {
          samples: new Promise<Awaited<ReturnType<typeof sampleOpening>>>((resolve) => {
            menu.addEventListener('beforetoggle', () => resolve(sampleOpening()), { once: true });
          }),
        };
      });
      await input.click();
      await page.mouse.move(1050, 950);
      const samples = await opening.evaluate(({ samples }) => samples);
      await opening.dispose();
      const popup = page.getByRole('listbox', { name, exact: true });
      const scroller = popup.locator('[data-part="scrollport"]');
      assert(
        samples.every((sample) => sample.gutter > 0),
        'test must exercise classic scrollbars',
      );
      assert(
        samples.every((sample) => sample.width === 'thin' && sample.scrollbar.endsWith(sample.background)),
        'native scrollbar track matches the menu surface',
      );
      assert(
        samples.every((sample) => sample.overflowX <= 1),
        'no horizontal overflow throughout opening',
      );
      assert(
        samples.some((sample) => sample.transform !== 'matrix(1, 0, 0, 1, 0, 0)'),
        'opening animation is sampled',
      );
      await scroller.evaluate((element) => {
        element.scrollTop = 0;
      });
      await popup.screenshot({ path: `${output}/${scheme}-${name.replace(' ', '-')}-top.png` });
      const restingColor = await scroller.evaluate((element) => getComputedStyle(element).scrollbarColor);
      await scroller.hover();
      assert.notEqual(
        await scroller.evaluate((element) => getComputedStyle(element).scrollbarColor),
        restingColor,
        'hover strengthens the thumb',
      );
      await page.mouse.wheel(0, 800);
      await page.waitForFunction(
        (id) => {
          const scroller = id ? document.getElementById(id)?.querySelector('[data-part="scrollport"]') : null;
          return (scroller?.scrollTop ?? 0) > 0;
        },
        await popup.getAttribute('id'),
      );
      await input.press('End');
      await popup.getByRole('option').last().waitFor();
      await popup.screenshot({ path: `${output}/${scheme}-${name.replace(' ', '-')}-end.png` });
      await input.press('Escape');
      const closing = await scroller.evaluate(async (element) => {
        const surface = element.closest<HTMLElement>('[data-part="surface"]')!;
        const samples = [];
        for (let i = 0; i < 16; i++) {
          samples.push({
            transform: getComputedStyle(surface).transform,
            overflow: element.scrollWidth - element.clientWidth,
          });
          await new Promise(requestAnimationFrame);
        }
        return samples;
      });
      assert(
        closing.every((sample) => sample.overflow <= 1),
        'no horizontal overflow during exit',
      );
      assert(
        closing.some((sample) => sample.transform !== 'matrix(1, 0, 0, 1, 0, 0)'),
        'exit animation retained',
      );
    }
  }
  assert.deepEqual(errors, []);
  console.log('Select shared presentation, motion, virtual collection, focus and ARIA checks passed.');
} finally {
  await browser.close();
  await server.close();
}
