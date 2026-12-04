import '@/styles/themes/default.css';
import { createApp, h, nextTick, ref, type App } from 'vue';
import { BottomSheet, Dialog, SideSheet } from '@/index';

import './style.css';

const open = ref(true);
const nestedDialog = ref<HTMLDialogElement>();
let nestedBackdrop: Animation | undefined;
let closeStartedAt = 0;
let closedElapsed: number | null = null;

const focusSurfaces = { 'bottom-sheet': BottomSheet, dialog: Dialog, 'side-sheet': SideSheet };
let focusApp: App<Element> | undefined;

function getSheetFrame(dialog: HTMLDialogElement) {
  const style = getComputedStyle(dialog);
  const backdrop = getComputedStyle(dialog, '::backdrop');
  const rect = dialog.getBoundingClientRect();
  const transform = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform);

  return {
    open: dialog.open,
    display: style.display,
    anchorX: rect.x - transform.m41,
    width: rect.width,
    top: rect.top,
    scrollTop: dialog.scrollTop,
    locked: document.body.hasAttribute('data-m3-scroll-lock'),
    focusedId: document.activeElement?.id,
    scrimColor: backdrop.backgroundColor,
    scrimOpacity: backdrop.opacity,
  };
}

async function pauseSheetMotion(dialog: HTMLDialogElement, progress: number) {
  const slide = dialog
    .getAnimations()
    .find((animation) => animation instanceof CSSTransition && animation.transitionProperty === 'transform');
  const scrim = dialog.getAnimations({ subtree: true }).find((animation) => {
    if (!(animation instanceof CSSTransition) || animation.transitionProperty !== 'background-color') return false;
    const effect = animation.effect as KeyframeEffect;
    return effect.target === dialog && effect.pseudoElement === '::backdrop';
  });
  if (!slide || !scrim) throw new Error('Expected both the sheet slide and the backdrop transition');

  for (const animation of [slide, scrim]) {
    animation.pause();
    animation.currentTime = progress * animation.effect!.getComputedTiming().activeDuration;
  }
  await Promise.all([slide.ready, scrim.ready]);
}

window.__nativeDialogExitFixture = {
  async close() {
    nestedDialog.value!.showModal();
    nestedBackdrop = nestedDialog.value!.animate(
      { opacity: [0.5, 1] },
      { duration: 1000, iterations: Infinity, pseudoElement: '::backdrop' },
    );
    closeStartedAt = performance.now();
    open.value = false;
    await nextTick();

    const dialog = document.querySelector<HTMLDialogElement>('.m3-dialog')!;
    const animations = dialog.getAnimations({ subtree: true });

    return {
      hasNestedBackdrop: animations.includes(nestedBackdrop),
      hasActionsTransition: animations.some(
        (animation) =>
          (animation.effect as KeyframeEffect | null)?.target === dialog.querySelector('.m3-dialog-actions'),
      ),
      hasBackdropTransition: animations.some((animation) => {
        const effect = animation.effect as KeyframeEffect | null;
        return effect?.target === dialog && effect.pseudoElement === '::backdrop';
      }),
    };
  },
  finishNestedDialog() {
    const state = nestedBackdrop!.playState;
    nestedBackdrop!.cancel();
    nestedBackdrop = undefined;
    nestedDialog.value!.close();
    return state;
  },
  getClosedElapsed() {
    return closedElapsed;
  },
  mountFocusSurface(kind) {
    focusApp?.unmount();
    focusApp = createApp({
      setup() {
        const open = ref(false);
        const closeCount = ref(0);
        const closedCount = ref(0);

        return () => [
          h(
            'button',
            {
              id: 'surface-trigger',
              onClick: () => (open.value = true),
              'data-close-count': closeCount.value,
              'data-closed-count': closedCount.value,
            },
            'Open surface',
          ),
          h(
            focusSurfaces[kind],
            {
              open: open.value,
              'onUpdate:open': (nextOpen: boolean) => (open.value = nextOpen),
              onClose: () => closeCount.value++,
              onClosed: () => closedCount.value++,
            },
            {
              default: () =>
                h('button', { id: 'surface-action', autofocus: true, onClick: () => (open.value = false) }, 'Close'),
            },
          ),
          h('button', { id: 'after-surface' }, 'After surface'),
        ];
      },
    });
    focusApp.mount('#app');
  },
  async sampleSheetExit() {
    const trigger = document.querySelector<HTMLButtonElement>('#surface-trigger')!;
    const action = document.querySelector<HTMLButtonElement>('#surface-action')!;
    const dialog = action.closest('dialog')!;
    const before = getSheetFrame(dialog);
    const frames = [];
    const deadline = performance.now() + 3000;
    action.click();
    while (trigger.dataset.closedCount === '0') {
      await new Promise(requestAnimationFrame);
      if (performance.now() > deadline) throw new Error('Sheet exit did not reach closed');
      const frame = getSheetFrame(dialog);
      if (frame.display !== 'none') frames.push(frame);
    }
    return { before, frames, after: getSheetFrame(dialog), pageWidth: document.documentElement.clientWidth };
  },
  async interruptBottomSheet(reopen) {
    const trigger = document.querySelector<HTMLButtonElement>('#surface-trigger')!;
    const dialog = document.querySelector<HTMLDialogElement>('.m3-bottom-sheet')!;
    trigger.focus();
    trigger.click();
    await nextTick();
    const initiallyFocused = document.activeElement?.id;

    if (reopen) {
      await Promise.all(dialog.getAnimations({ subtree: true }).map(({ finished }) => finished));
      const closed = new Promise<void>((resolve) => dialog.addEventListener('close', () => resolve(), { once: true }));
      dialog.close();
      await closed;
    }
    // Interrupt a known intermediate position regardless of refresh rate and test runner load.
    await pauseSheetMotion(dialog, 0.2);
    const before = getSheetFrame(dialog);
    if (reopen) {
      trigger.click();
      await nextTick();
    } else {
      dialog.close();
    }
    const after = getSheetFrame(dialog);
    await pauseSheetMotion(dialog, 0.5);
    const moving = getSheetFrame(dialog);
    for (const animation of dialog.getAnimations({ subtree: true })) {
      if (animation.playState === 'paused') animation.play();
    }
    return { initiallyFocused, before, after, moving };
  },
  async unmountWithPausedExit() {
    open.value = true;
    await nextTick();
    const dialog = document.querySelector<HTMLDialogElement>('.m3-dialog')!;
    const surface = dialog.querySelector<HTMLElement>('.m3-dialog-surface')!;
    const motion = surface.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 1_000, iterations: Infinity });
    motion.pause();

    closedElapsed = null;
    open.value = false;
    await nextTick();
    await new Promise<void>((resolve) => setTimeout(resolve, 750));
    if (closedElapsed !== null) throw new Error('The dialog completed its exit while owned motion was paused');

    // Retarget the animation so the consumer can keep it without keeping the dialog as its target.
    const parking = document.createElement('div');
    document.body.append(parking);
    (motion.effect as KeyframeEffect).target = parking;
    const target = new WeakRef(dialog);
    app?.unmount();
    // The development reload callback can still hold the mounted vnode.
    app = undefined;
    return { target, motion };
  },
};

let app: App<Element> | undefined = createApp({
  setup() {
    return () =>
      h(
        Dialog,
        {
          open: open.value,
          'onUpdate:open': (nextOpen: boolean) => {
            open.value = nextOpen;
          },
          onClosed: () => {
            closedElapsed = performance.now() - closeStartedAt;
          },
        },
        {
          headline: () => 'Exit lifecycle',
          default: () => [
            h('span', { class: 'infinite-slot-animation' }, 'Animated slot content'),
            h('dialog', { ref: nestedDialog }, 'Nested dialog'),
          ],
          actions: () => h('span', 'Action'),
        },
      );
  },
});
app.mount('#app');

declare global {
  interface Window {
    __nativeDialogExitFixture: {
      close(): Promise<{
        hasNestedBackdrop: boolean;
        hasActionsTransition: boolean;
        hasBackdropTransition: boolean;
      }>;
      finishNestedDialog(): AnimationPlayState;
      getClosedElapsed(): number | null;
      mountFocusSurface(kind: keyof typeof focusSurfaces): void;
      sampleSheetExit(): Promise<{
        before: ReturnType<typeof getSheetFrame>;
        frames: ReturnType<typeof getSheetFrame>[];
        after: ReturnType<typeof getSheetFrame>;
        pageWidth: number;
      }>;
      interruptBottomSheet(reopen: boolean): Promise<{
        initiallyFocused: string | undefined;
        before: ReturnType<typeof getSheetFrame>;
        after: ReturnType<typeof getSheetFrame>;
        moving: ReturnType<typeof getSheetFrame>;
      }>;
      unmountWithPausedExit(): Promise<{ target: WeakRef<HTMLDialogElement>; motion: Animation }>;
    };
  }
}
