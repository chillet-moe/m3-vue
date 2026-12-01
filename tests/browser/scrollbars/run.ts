import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium, type Locator } from 'playwright';
import { createServer } from 'vite';
import { openFixture } from '../fonts';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable',
  ignoreDefaultArgs: ['--hide-scrollbars'],
  args: ['--disable-features=OverlayScrollbar,FluentOverlayScrollbar'],
});
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 360 } });
  page.setDefaultTimeout(10000);
  await page.addInitScript('window.__name = (fn) => fn');
  mkdirSync('.tmp/scrollbars', { recursive: true });
  const verify = async (region: Locator, surface: Locator, name: string) => {
    await surface.evaluate(async (el) => {
      await Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})));
    });
    const metrics = await region.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        width: style.scrollbarWidth,
        colors: style.scrollbarColor,
        gutter: (el as HTMLElement).offsetWidth - el.clientWidth,
        overflows: el.scrollHeight > el.clientHeight,
        horizontalOverflow: el.scrollWidth > el.clientWidth,
      };
    });
    assert.equal(metrics.width, 'thin', name);
    assert(metrics.gutter > 0 && metrics.overflows, `${name}: visible native scrollbar`);
    assert.equal(metrics.horizontalOverflow, false, name);
    const background = await surface.evaluate((el) => getComputedStyle(el).backgroundColor);
    assert(metrics.colors.endsWith(background), `${name}: track matches painted surface`);
    await region.hover();
    await page.mouse.wheel(0, 150);
    await page.waitForFunction((el) => el !== null && el.scrollTop > 0, await region.elementHandle());
    await surface.screenshot({ path: `.tmp/scrollbars/${name}.png` });
  };
  const verifyRoundedCorners = async (surface: Locator, region: Locator, name: string) => {
    // A matching track color can hide a square corner even when the computed radius is correct.
    const geometry = await surface.evaluate((el) => {
      const style = getComputedStyle(el);
      return { border: parseFloat(style.borderRightWidth), radius: parseFloat(style.borderTopRightRadius) };
    });
    await region.evaluate((el) => {
      el.style.scrollbarColor = 'lime lime';
    });
    for (const end of ['top', 'bottom'] as const) {
      const overflow = await region.evaluate((el, end) => {
        el.scrollTop = end === 'top' ? 0 : el.scrollHeight;
        return el.scrollHeight - el.clientHeight;
      }, end);
      assert(overflow > 0, name + ': fixture must overflow');
      const png = await surface.screenshot({ animations: 'disabled' });
      const pixels = await page.evaluate(
        async ({ image, end, border, radius }) => {
          const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + image)).blob());
          const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
          ctx.drawImage(bitmap, 0, 0);
          // Sample the same column inside the border box, outside and inside the rounded arc.
          const x = bitmap.width - Math.ceil(border) - 2;
          const trackAt = (inset: number) => {
            const y = end === 'top' ? inset : bitmap.height - 1 - inset;
            const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
            return g! > 200 && r! < 60 && b! < 60;
          };
          return { corner: trackAt(Math.ceil(border) + 1), track: trackAt(Math.ceil(radius) + 2) };
        },
        { image: png.toString('base64'), end, ...geometry },
      );
      assert.deepEqual(pixels, { corner: false, track: true }, name + ': ' + end + ' scrollbar follows border');
    }
    await region.evaluate((el) => {
      el.style.removeProperty('scrollbar-color');
    });
  };

  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await openFixture(page, new URL('/tests/browser/density/', server.resolvedUrls!.local[0]).href);
    await page.evaluate((value) => (document.documentElement.style.colorScheme = value), scheme);
    for (const [kind, scope, part] of [
      ['date', 'date-picker', 'years'],
      ['range', 'date-range-picker', 'calendars'],
      ['time', 'time-picker', 'content'],
    ]) {
      await page.getByTestId(`open-${kind}`).click();
      const root = page.locator(`[data-scope="${scope}"][data-part="root"]`).last();
      await root.waitFor({ state: 'visible' });
      if (kind === 'date') await root.locator('[data-part="year-switch"]').click();
      const region = root.locator(`[data-part="${part}"]`).first();
      const surface = root.locator('[data-part="surface"]').first();
      await verify(region, surface, `${scheme}-${kind}`);
      if (kind === 'time') await verifyRoundedCorners(surface, region, 'TimePicker');
      await page.keyboard.press('Escape');
      await root.waitFor({ state: 'hidden' });
    }
    await openFixture(page, new URL('/tests/browser/dialog-spacing/', server.resolvedUrls!.local[0]).href);
    await page.evaluate((value) => (document.documentElement.style.colorScheme = value), scheme);
    for (const kind of ['dialog', 'side-sheet', 'bottom-sheet'] as const) {
      await page.evaluate(
        (kind) => window.__dialogSpacing({ kind, headline: true, icon: false, actions: true, long: true }),
        kind,
      );
      const root = page.locator('dialog[open]');
      const surface = kind === 'side-sheet' ? root : root.locator('[data-part="surface"]');
      await verify(root.locator('[data-part="content"]'), surface, `${scheme}-${kind}`);
    }
  }
  await page.setViewportSize({ width: 1000, height: 800 });
  await openFixture(page, new URL('/tests/browser/overlay-appearance/', server.resolvedUrls!.local[0]).href);
  for (const name of ['Workspace', 'Find workspace']) {
    await page.getByRole('combobox', { name, exact: true }).click();
    const popup = page.getByRole('listbox', { name, exact: true });
    const surface = popup.locator('[data-part="container"]');
    await verifyRoundedCorners(surface, popup.locator('[data-part="scrollport"]'), name);
    // A clipping positioning ancestor can hide the shadow while leaving its computed style intact.
    const bounds = await surface.boundingBox();
    assert(bounds);
    const clip = { x: Math.floor(bounds.x) - 2, y: Math.floor(bounds.y + bounds.height / 2), width: 1, height: 1 };
    const shadow = await page.screenshot({ clip });
    await surface.evaluate((el) => {
      el.style.boxShadow = 'none';
    });
    assert(!shadow.equals(await page.screenshot({ clip })), name + ': shadow paints outside the surface');
    await surface.evaluate((el) => {
      el.style.removeProperty('box-shadow');
    });
    await page.keyboard.press('Escape');
  }
  const popover = page.locator('[data-scope="popover"][data-part="root"]');
  await popover.evaluate((el) => el.style.setProperty('--md-popover-max-height', '4rem'));
  await page.getByRole('button', { name: 'Popover', exact: true }).click();
  await verifyRoundedCorners(
    popover.locator('[data-part="surface"]'),
    popover.locator('[data-part="content"]'),
    'Popover',
  );
  await page.keyboard.press('Escape');

  for (const overflowProperty of ['overflow', 'overflow-x']) {
    await openFixture(page, new URL('/tests/browser/dialog-spacing/', server.resolvedUrls!.local[0]).href);
    await page.evaluate((property) => {
      document.body.style.setProperty(property, 'scroll', 'important');
      document.body.style.setProperty('padding-right', '4px', 'important');
      document.body.style.color = 'blue';
      document.documentElement.style.setProperty('--scrollbar-width', '7px', 'important');
      return window.__dialogSpacing({ kind: 'dialog', headline: true, icon: false, actions: false, long: false });
    }, overflowProperty);
    assert.deepEqual(
      await page.evaluate(() => {
        const style = getComputedStyle(document.body);
        return [style.overflowX, style.overflowY];
      }),
      ['hidden', 'hidden'],
    );
    await page.evaluate(() => {
      document.body.style.color = 'red';
      document.body.style.setProperty('--consumer-theme', 'dark');
      document.querySelector<HTMLDialogElement>('dialog[open]')!.close();
    });
    await page.waitForFunction(() => !document.body.hasAttribute('data-m3-scroll-lock'));
    assert.deepEqual(
      await page.evaluate(() => {
        const style = document.body.style;
        return {
          overflowX: style.overflowX,
          overflowY: style.overflowY,
          priorityX: style.getPropertyPriority('overflow-x'),
          priorityY: style.getPropertyPriority('overflow-y'),
          padding: style.paddingRight,
          paddingPriority: style.getPropertyPriority('padding-right'),
          color: style.color,
          theme: style.getPropertyValue('--consumer-theme'),
          scrollbar: document.documentElement.style.getPropertyValue('--scrollbar-width'),
          scrollbarPriority: document.documentElement.style.getPropertyPriority('--scrollbar-width'),
        };
      }),
      {
        overflowX: 'scroll',
        overflowY: overflowProperty === 'overflow' ? 'scroll' : '',
        priorityX: 'important',
        priorityY: overflowProperty === 'overflow' ? 'important' : '',
        padding: '4px',
        paddingPriority: 'important',
        color: 'red',
        theme: 'dark',
        scrollbar: '7px',
        scrollbarPriority: 'important',
      },
    );
  }
  console.log('Native scrollbar colors, scrolling and rounded surface clipping verified.');
} finally {
  await browser.close();
  await server.close();
}
