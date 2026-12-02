import assert from 'node:assert/strict';
import type { Locator } from 'playwright';

export async function verifyRoundedCorners(
  surface: Locator,
  region: Locator,
  name: string,
  axis: 'vertical' | 'horizontal' = 'vertical',
) {
  // A matching track color can hide a square corner even when the computed radius is correct.
  const geometry = await surface.evaluate((el, horizontal) => {
    const style = getComputedStyle(el);
    return {
      border: parseFloat(horizontal ? style.borderBottomWidth : style.borderRightWidth),
      radius: parseFloat(horizontal ? style.borderBottomLeftRadius : style.borderTopRightRadius),
    };
  }, axis === 'horizontal');
  await region.evaluate((el) => {
    el.style.scrollbarColor = 'lime lime';
  });
  for (const end of ['start', 'end'] as const) {
    const overflow = await region.evaluate(
      (el, { axis, end }) => {
        if (axis === 'horizontal') {
          el.scrollLeft = end === 'start' ? 0 : el.scrollWidth;
          return el.scrollWidth - el.clientWidth;
        }
        el.scrollTop = end === 'start' ? 0 : el.scrollHeight;
        return el.scrollHeight - el.clientHeight;
      },
      { axis, end },
    );
    assert(overflow > 0, name + ': fixture must overflow');
    const png = await surface.screenshot({ animations: 'disabled' });
    const pixels = await surface.page().evaluate(
      async ({ image, end, border, radius, axis }) => {
        const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + image)).blob());
        const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
        ctx.drawImage(bitmap, 0, 0);
        // Sample the track near the outer edge, outside and inside the rounded arc.
        const horizontal = axis === 'horizontal';
        const length = horizontal ? bitmap.width : bitmap.height;
        const edge = (horizontal ? bitmap.height : bitmap.width) - Math.ceil(border) - 2;
        const trackAt = (inset: number) => {
          const along = end === 'start' ? inset : length - 1 - inset;
          const [x, y] = horizontal ? [along, edge] : [edge, along];
          const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
          return g! > 200 && r! < 60 && b! < 60;
        };
        return { corner: trackAt(Math.ceil(border) + 1), track: trackAt(Math.ceil(radius) + 2) };
      },
      { image: png.toString('base64'), end, axis, ...geometry },
    );
    assert.deepEqual(pixels, { corner: false, track: true }, name + ': ' + end + ' scrollbar follows border');
  }
  await region.evaluate((el) => {
    el.style.removeProperty('scrollbar-color');
  });
}
