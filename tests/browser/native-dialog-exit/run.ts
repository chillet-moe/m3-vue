import { openFixture } from '../fonts';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium, type Browser } from 'playwright';
import { createServer, type ViteDevServer } from 'vite';

const fixturePath = '/tests/browser/native-dialog-exit/';
const systemChromePath = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';

let browser: Browser | undefined;
let server: ViteDevServer | undefined;

try {
  server = await createServer({
    server: {
      host: '127.0.0.1',
      port: 0,
    },
  });
  await server.listen();

  browser = await chromium.launch({
    ...(existsSync(systemChromePath) ? { executablePath: systemChromePath } : {}),
    headless: true,
    ignoreDefaultArgs: ['--hide-scrollbars'],
    args: ['--disable-features=OverlayScrollbar,FluentOverlayScrollbar'],
  });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const serverUrl = server.resolvedUrls?.local[0];
  assert(serverUrl, 'Vite did not expose a local development URL');

  await openFixture(page, new URL(fixturePath, serverUrl).href, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(document.querySelector('.m3-dialog[open] .m3-dialog-actions')));
  await page.waitForTimeout(700);

  const observedAnimations = await page.evaluate(() => window.__nativeDialogExitFixture.close());
  assert(observedAnimations.hasNestedBackdrop, 'The fixture should exercise a descendant backdrop animation');
  assert(observedAnimations.hasActionsTransition, 'The fixture should exercise the owned actions transition');
  assert(observedAnimations.hasBackdropTransition, 'The fixture should exercise the ::backdrop transition');

  await page.waitForFunction(() => window.__nativeDialogExitFixture.getClosedElapsed() !== null, undefined, {
    timeout: 2500,
  });
  const closedElapsed = await page.evaluate(() => window.__nativeDialogExitFixture.getClosedElapsed());

  assert(closedElapsed !== null);
  assert(closedElapsed >= 550, `closed fired before the 650ms owned exit completed (${closedElapsed}ms)`);
  assert(closedElapsed < 2000, `closed was blocked by the infinite slot animation (${closedElapsed}ms)`);

  assert.equal(
    await page.evaluate(() => window.__nativeDialogExitFixture.finishNestedDialog()),
    'running',
    'The parent must finish exiting while its descendant backdrop is still animating',
  );

  const pausedExit = await page.evaluateHandle(() => window.__nativeDialogExitFixture.unmountWithPausedExit());
  const heap = await page.context().newCDPSession(page);
  await heap.send('HeapProfiler.collectGarbage');
  await heap.send('HeapProfiler.collectGarbage');
  assert.equal(
    await pausedExit.evaluate(({ target, motion }) => motion.playState === 'paused' && target.deref() === undefined),
    true,
    'Unmounting must release the dialog while the retargeted animation is still paused',
  );
  await pausedExit.evaluate(({ motion }) => motion.cancel());
  await pausedExit.dispose();
  await heap.detach();

  const focusedId = () => page.evaluate(() => document.activeElement?.id);
  const trigger = page.locator('#surface-trigger');
  const action = page.locator('#surface-action');
  for (const kind of ['dialog', 'bottom-sheet', 'side-sheet'] as const) {
    await page.evaluate((name) => window.__nativeDialogExitFixture.mountFocusSurface(name), kind);
    const modal = page.locator(`dialog[data-scope="${kind}"]`);

    await trigger.focus();
    await page.keyboard.press('Tab');
    assert.equal(await focusedId(), 'after-surface', kind);

    await trigger.press('Enter');
    if (kind !== 'dialog') assert.equal(await focusedId(), 'surface-action', `${kind} must honor native autofocus`);
    const openedWithSlide = await modal.evaluate(async (element) => {
      const slides = element
        .getAnimations()
        .some((animation) => (animation as CSSTransition).transitionProperty === 'transform');
      await Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished));
      return slides;
    });
    if (kind !== 'dialog') assert(openedWithSlide, `${kind} must slide in on its dialog root`);
    if (kind === 'side-sheet') {
      const bounds = await modal.boundingBox();
      assert(bounds);
      await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + 4);
      assert(
        await modal.evaluate((element: HTMLDialogElement) => element.open),
        'Clicking sheet padding keeps it open',
      );
    }
    if (kind === 'bottom-sheet') {
      const surface = modal.locator('[data-part="surface"]');
      const resting = await surface.boundingBox();
      const handle = await modal.locator('[data-part="drag-handle"]').boundingBox();
      assert(resting && handle);
      const x = handle.x + handle.width / 2;
      const y = handle.y + handle.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y - 60, { steps: 12 });
      const stretched = await surface.boundingBox();
      assert(stretched);
      assert(Math.abs(stretched.height - resting.height - 13.2) < 0.1, 'An upward drag extends the surface');
      assert.equal(stretched.y + stretched.height, resting.y + resting.height, 'The lower edge stays at the viewport');
      await page.mouse.up();
      await surface.evaluate(async (element) => {
        await Promise.all(element.getAnimations().map((animation) => animation.finished));
      });
      assert.deepEqual(await surface.boundingBox(), resting, 'The surface rebounds to its original geometry');
    }
    await action.focus();
    assert.equal(await focusedId(), 'surface-action', kind);

    const exit = await modal.evaluate((element: HTMLDialogElement) => {
      element.close();
      const animations = element.getAnimations({ subtree: true });
      for (const animation of animations) animation.pause();
      return {
        hasMotion: animations.length > 0,
        hasSlide: element
          .getAnimations()
          .some((animation) => (animation as CSSTransition).transitionProperty === 'transform'),
      };
    });
    assert(exit.hasMotion, `${kind} must animate after native close`);
    if (kind !== 'dialog') assert(exit.hasSlide, `${kind} must slide out on its dialog root`);
    await page.locator('#surface-trigger[data-close-count="1"]').waitFor();
    assert.equal(await focusedId(), 'surface-trigger', kind);
    assert.equal(await action.evaluate((element) => getComputedStyle(element).visibility), 'visible', kind);
    await action.focus();
    assert.equal(await focusedId(), 'surface-trigger', kind);
    await page.keyboard.press('Tab');
    assert.equal(await focusedId(), 'after-surface', kind);

    await trigger.press('Enter');
    const reopened = await modal.evaluate(async (element: HTMLDialogElement) => {
      if (!element.open) return false;
      const animations = element.getAnimations({ subtree: true });
      for (const animation of animations) {
        if (animation.playState === 'paused') animation.play();
      }
      await Promise.allSettled(animations.map((animation) => animation.finished));
      return element.open;
    });
    assert(reopened, `${kind} must reopen during its exit`);
    await action.focus();
    assert.equal(await focusedId(), 'surface-action', kind);
    assert.equal(await trigger.getAttribute('data-closed-count'), '0', `${kind} reopening must cancel the visual exit`);

    await page.keyboard.press('Escape');
    await page.locator('#surface-trigger[data-closed-count="1"]').waitFor();
    assert.equal(await focusedId(), 'surface-trigger', kind);
    if (kind !== 'dialog') {
      assert.equal(await modal.evaluate((element) => getComputedStyle(element).display), 'none');
    }
  }

  for (const [kind, width] of [
    ['bottom-sheet', 800],
    ['bottom-sheet', 420],
    ['side-sheet', 800],
  ] as const) {
    const label = `${kind} at ${width}px`;
    await page.setViewportSize({ width, height: 600 });
    const widthWithScrollbar = await page.evaluate((kind) => {
      document.body.style.minHeight = '200vh';
      window.__nativeDialogExitFixture.mountFocusSurface(kind);
      return document.documentElement.clientWidth;
    }, kind);
    assert(widthWithScrollbar < width, `${label} needs a classic page scrollbar`);
    await trigger.press('Enter');
    const modal = page.locator('dialog[open]');
    await modal.evaluate(async (element) => {
      await Promise.all(element.getAnimations({ subtree: true }).map(({ finished }) => finished));
    });

    const exit = await page.evaluate(() => window.__nativeDialogExitFixture.sampleSheetExit());
    assert(exit.frames.length > 1, `${label} must paint intermediate exit frames`);
    for (const frame of exit.frames) {
      assert(frame.locked, `${label} must keep the scroll lock while painted`);
      assert(Math.abs(frame.anchorX - exit.before.anchorX) < 0.1, `${label} must keep its horizontal anchor`);
      assert(Math.abs(frame.width - exit.before.width) < 0.1, `${label} must keep its width`);
    }
    assert.equal(exit.after.locked, false, `${label} must release its lock at closed`);
    assert.equal(exit.pageWidth, widthWithScrollbar, `${label} must restore the page scrollbar`);
  }

  await page.evaluate(() => document.body.style.removeProperty('min-height'));
  const bottomSheet = page.locator('dialog[data-scope="bottom-sheet"]');
  for (const reopen of [false, true]) {
    const motion = await page.evaluate(async (reopen) => {
      window.__nativeDialogExitFixture.mountFocusSurface('bottom-sheet');
      return window.__nativeDialogExitFixture.interruptBottomSheet(reopen);
    }, reopen);
    const label = reopen ? 'Reopening during exit' : 'Closing during entry';
    assert.equal(motion.initiallyFocused, 'surface-action', 'BottomSheet must focus the autofocus button on entry');
    assert.equal(motion.after.open, reopen, label);
    assert.equal(motion.after.locked, true, label);
    assert(Math.abs(motion.after.top - motion.before.top) < 1, `${label} must continue from the current position`);
    assert.equal(motion.after.scrimColor, motion.before.scrimColor, `${label} must keep the current backdrop color`);
    assert.equal(motion.before.scrimOpacity, '1', label);
    assert.equal(motion.after.scrimOpacity, '1', label);
    if (reopen) {
      assert.equal(motion.after.focusedId, 'surface-action', 'Reopening must restore native autofocus');
      assert.equal(motion.after.scrollTop, 0, 'Autofocus must not scroll the dialog root');
      assert(motion.moving.top < motion.after.top, 'The reopened sheet must slide in');
      await bottomSheet.evaluate(async (element) => {
        await Promise.all(element.getAnimations({ subtree: true }).map(({ finished }) => finished));
      });
      assert.equal(
        await trigger.getAttribute('data-closed-count'),
        '0',
        'Reopening must cancel the pending closed event',
      );
    } else {
      assert(motion.moving.top > motion.after.top, 'The interrupted sheet must slide out');
      await page.locator('#surface-trigger[data-closed-count="1"]').waitFor();
      assert.equal(await bottomSheet.evaluate((element) => getComputedStyle(element).display), 'none');
    }
  }

  const handle = await bottomSheet.locator('[data-part="drag-handle"]').boundingBox();
  assert(handle);
  const handleX = handle.x + handle.width / 2;
  const handleY = handle.y + handle.height / 2;
  await page.mouse.move(handleX, handleY);
  await page.mouse.down();
  await page.mouse.move(handleX, handleY - 60, { steps: 8 });
  assert.equal(await bottomSheet.getAttribute('data-dragging'), 'true');
  await page.keyboard.press('Escape');
  const dragExit = await bottomSheet.evaluate((dialog: HTMLDialogElement) => ({
    open: dialog.open,
    locked: document.body.hasAttribute('data-m3-scroll-lock'),
    slide: dialog
      .getAnimations()
      .some((animation) => animation instanceof CSSTransition && animation.transitionProperty === 'transform'),
  }));
  assert.deepEqual(
    dragExit,
    { open: false, locked: true, slide: true },
    'Escape during a drag must start the exit slide',
  );
  await page.mouse.up();
  await page.locator('#surface-trigger[data-closed-count="1"]').waitFor();
  assert.equal(await focusedId(), 'surface-trigger');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trigger.press('Enter');
  assert.equal(await focusedId(), 'surface-action');
  await page.mouse.click(5, 5);
  await page.locator('#surface-trigger[data-closed-count="2"]').waitFor();
  assert.equal(await focusedId(), 'surface-trigger');
  await page.keyboard.press('Tab');
  assert.equal(await focusedId(), 'after-surface');

  console.log('Native dialog exit lifecycle browser regression passed.');
} finally {
  await browser?.close();
  await server?.close();
}
