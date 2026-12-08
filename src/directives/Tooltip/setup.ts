import './vTooltip.css';
import {
  areNormalizedTooltipOptionsEqual,
  ensureTipElement,
  normalizeBinding,
  placementToTranslate,
  readFallbackPosition,
  resolvePlacement,
  opposite,
  supportsAnchorPositioning,
  supportsPopover,
} from './helpers';
import { acquireAnchorName } from '@/internal/anchorName';
import { registerSharedViewportChange } from '@/internal/sharedViewportChange';
import type { Placement, State, TooltipBindingValue, TooltipTriggerAriaMode } from './types';

type TooltipSetupOptions = {
  anchor?: HTMLElement;
  anchorName?: string;
  manual?: boolean;
  triggerAria?: TooltipTriggerAriaMode;
};

export function setupTooltip(
  trigger: HTMLElement,
  binding: TooltipBindingValue,
  options: TooltipSetupOptions = {},
): State {
  return bindTooltip(trigger, binding, options);
}

function bindTooltip(
  trigger: HTMLElement,
  binding: TooltipBindingValue,
  options: TooltipSetupOptions,
  existingState?: State,
): State {
  const document = trigger.ownerDocument;
  const window = document.defaultView!;
  let frame = 0;
  let fadeTimer = 0;
  let disposed = false;
  let opts = normalizeBinding(binding);
  let triggerAria = options.triggerAria ?? opts.triggerAria;
  let { tip, created, cleanupTriggerAttributes } = ensureTipElement(opts, trigger, triggerAria);

  const anchor = options.anchor ?? trigger;
  const canPopover = supportsPopover(tip);
  const canAnchor = supportsAnchorPositioning();
  const anchorName = options.anchorName ?? `--vtt-anchor-${tip.id}`;
  const releaseAnchorName = acquireAnchorName(anchor, anchorName);
  const animMs = opts.animDuration;
  type DeferredOffsetHandle = { kind: 'idle'; id: number } | { kind: 'timeout'; id: number } | null;
  const applyOffsetCSS = (placement: Placement) => {
    const translate = placementToTranslate(placement, opts.offset);

    if (translate) {
      tip.style.setProperty('translate', translate);
      return;
    }

    tip.style.removeProperty('translate');
  };
  let deferredOffsetHandle: DeferredOffsetHandle = null;
  const cancelDeferredOffset = () => {
    if (!deferredOffsetHandle) {
      return;
    }

    if (deferredOffsetHandle.kind === 'idle') {
      (
        window as Window &
          typeof globalThis & {
            cancelIdleCallback?: (handle: number) => void;
          }
      ).cancelIdleCallback?.(deferredOffsetHandle.id);
    } else {
      window.clearTimeout(deferredOffsetHandle.id);
    }

    deferredOffsetHandle = null;
  };
  const scheduleDeferredOffset = () => {
    cancelDeferredOffset();
    if (isOpen || canAnchor) {
      return;
    }

    const run = () => {
      deferredOffsetHandle = null;
      if (isOpen) {
        return;
      }
      applyOffsetCSS(opts.placement);
    };

    const idleApi = window as Window &
      typeof globalThis & {
        requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
      };

    if (idleApi.requestIdleCallback) {
      deferredOffsetHandle = {
        kind: 'idle',
        id: idleApi.requestIdleCallback(
          () => {
            run();
          },
          { timeout: 200 },
        ),
      };
      return;
    }

    deferredOffsetHandle = {
      kind: 'timeout',
      id: window.setTimeout(run, 0),
    };
  };

  tip.style.setProperty('position-anchor', anchorName);

  function applyAnchorCSS() {
    tip.style.setProperty('position', 'fixed');
    tip.style.removeProperty('left');
    tip.style.removeProperty('top');
    tip.dataset.vttFallback = '0';
  }

  function applyFallbackCSS() {
    tip.dataset.vttFallback = '1';
    tip.style.setProperty('position', 'fixed');
    tip.style.removeProperty('position-area');
    tip.style.removeProperty('position-try-fallbacks');
  }

  if (canAnchor) applyAnchorCSS();
  else applyFallbackCSS();

  let openTimer = 0;
  let closeTimer = 0;
  let longPressTimer = 0;
  let suppressClickUntil = 0;
  let isOpen = false;
  let internalClosePending = false;
  let removeFallbackPositionListener: (() => void) | null = null;

  const removeFallbackPositionListeners = () => {
    removeFallbackPositionListener?.();
    removeFallbackPositionListener = null;
  };

  const addFallbackPositionListeners = () => {
    if (canAnchor || removeFallbackPositionListener) return;

    // Generated native popovers contain only text. Authored or non-native surfaces
    // can affect the geometry of other triggers, so keep their position in the update order.
    removeFallbackPositionListener = registerSharedViewportChange(
      trigger.ownerDocument,
      created && canPopover
        ? { prepare: prepareFallbackMeasurement, measure: measureFallbackPosition }
        : repositionFallback,
    );
  };

  const syncClosedPopoverState = () => {
    if (isOpen) {
      isOpen = false;
    }

    removeFallbackPositionListeners();
    setExpanded(false);
    scheduleDeferredOffset();
  };

  const syncOpenPopoverState = () => {
    if (!isOpen) {
      isOpen = true;
    }

    setExpanded(true);
    cancelDeferredOffset();
  };

  const clearTimers = () => {
    if (openTimer) window.clearTimeout(openTimer);
    if (closeTimer) window.clearTimeout(closeTimer);
    if (longPressTimer) window.clearTimeout(longPressTimer);
    openTimer = 0;
    closeTimer = 0;
    longPressTimer = 0;
  };

  const setExpanded = (value: boolean) => {
    if (triggerAria !== 'controls') {
      return;
    }

    trigger.setAttribute('aria-expanded', value ? 'true' : 'false');
  };

  const hasKeyboardFocus = () => {
    const activeElement = document.activeElement as Element | null;
    return Boolean(activeElement && trigger.contains(activeElement) && trigger.matches(':focus-visible'));
  };

  const tipHasFocus = () => {
    const activeElement = document.activeElement as Element | null;
    return Boolean(activeElement && tip.contains(activeElement));
  };

  const hasOpenReason = () => {
    return trigger.matches(':hover') || tip.matches(':hover') || hasKeyboardFocus() || tipHasFocus();
  };

  const prepareFallbackMeasurement = () => {
    if (!isOpen) return;
    tip.style.removeProperty('translate');
    tip.style.removeProperty('--_vtt-width');
  };

  const measureFallbackPosition = () => {
    if (!isOpen) return;

    const { x, y, placement } = readFallbackPosition(
      tip,
      anchor,
      resolvePlacement(anchor, opts.placement),
      opts.offset,
    );
    return () => {
      tip.style.position = 'fixed';
      tip.style.left = `${x}px`;
      tip.style.top = `${y}px`;
      applyOffsetCSS(placement);
    };
  };

  const repositionFallback = () => {
    prepareFallbackMeasurement();
    measureFallbackPosition()?.();
  };

  const applyAnchorPlacement = () => {
    const { side, align } = resolvePlacement(anchor, opts.placement);
    // An explicit center confines the available cross-axis space to the anchor's size.
    tip.style.setProperty('position-area', align ? `${side} span-${opposite[align]}` : side);
    const flips = 'flip-block, flip-inline, flip-block flip-inline';
    if ((side === 'top' || side === 'bottom') && align) {
      // Keep the preferred side and slide just far enough to clear the viewport edge.
      const shift = `--vtt-${side}-${opposite[align]}`;
      tip.style.setProperty('position-try-fallbacks', `${shift}, ${flips}, ${shift} flip-block`);
    } else {
      tip.style.setProperty('position-try-fallbacks', `${flips}, --vtt-wrap, --vtt-wrap flip-inline`);
    }
    return side;
  };

  const syncOpenPosition = () => {
    if (!canAnchor) {
      repositionFallback();
      return;
    }
    const side = applyAnchorPlacement();
    tip.style.removeProperty('translate');
    const box = tip.getBoundingClientRect();
    const target = anchor.getBoundingClientRect();
    // A corner placement can be far from the anchor center on the alignment axis.
    // Only the preferred side's axis can determine whether position-try flipped it.
    if (side === 'top' || side === 'bottom') {
      const above = box.top + box.height / 2 < target.top + target.height / 2;
      applyOffsetCSS(above ? 'top' : 'bottom');
    } else {
      const left = box.left + box.width / 2 < target.left + target.width / 2;
      applyOffsetCSS(left ? 'left' : 'right');
    }
  };

  const openNow = () => {
    clearTimers();
    cancelDeferredOffset();
    if (isOpen) return;

    isOpen = true;
    setExpanded(true);
    addFallbackPositionListeners();

    window.cancelAnimationFrame(frame);
    if (canPopover) {
      tip.style.visibility = 'hidden';
      try {
        (tip as HTMLElement & { showPopover: () => void }).showPopover();
      } catch {}
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (disposed) return;
        syncOpenPosition();
        tip.style.visibility = '';
      });
      return;
    }

    tip.hidden = false;
    tip.dataset.vttOpen = '0';
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      if (disposed) return;
      tip.dataset.vttOpen = '1';
      syncOpenPosition();
    });
  };

  const closeNow = () => {
    clearTimers();
    if (!isOpen) return;

    isOpen = false;
    setExpanded(false);
    removeFallbackPositionListeners();

    if (canPopover) {
      internalClosePending = true;
      try {
        (tip as HTMLElement & { hidePopover: () => void }).hidePopover();
      } catch {
        internalClosePending = false;
      }
      scheduleDeferredOffset();
      return;
    }

    tip.dataset.vttOpen = '0';
    fadeTimer = window.setTimeout(() => {
      if (disposed) return;
      if (tip.dataset.vttOpen === '1') return;
      tip.hidden = true;
      scheduleDeferredOffset();
    }, animMs);
  };

  const scheduleOpen = (delay: number) => {
    clearTimers();
    openTimer = window.setTimeout(openNow, delay);
  };

  const scheduleClose = (delay: number) => {
    clearTimers();
    closeTimer = window.setTimeout(() => {
      if (hasOpenReason()) return;
      closeNow();
    }, delay);
  };

  const onDocPointerDown = (ev: Event) => {
    if (!isOpen && !openTimer && !closeTimer && !longPressTimer) return;
    const target = ev.target as Node | null;
    if (!target) return;
    if (trigger.contains(target) || tip.contains(target)) return;
    closeNow();
  };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') closeNow();
  };

  const onTriggerEnter = () => scheduleOpen(opts.openDelay);
  const onTriggerLeave = () => scheduleClose(opts.closeDelay);
  const onTipEnter = () => scheduleOpen(0);
  const onTipLeave = () => scheduleClose(opts.closeDelay);
  const onFocusIn = () => scheduleOpen(0);
  const onFocusOut = (ev: FocusEvent) => {
    const next = ev.relatedTarget as Node | null;
    if (next && (trigger.contains(next) || tip.contains(next))) return;
    scheduleClose(0);
  };

  let startX = 0;
  let startY = 0;

  const cancelLongPress = () => {
    if (longPressTimer) window.clearTimeout(longPressTimer);
    longPressTimer = 0;
  };

  const onPointerDown = (ev: PointerEvent) => {
    if (ev.pointerType !== 'touch') return;

    startX = ev.clientX;
    startY = ev.clientY;

    cancelLongPress();
    longPressTimer = window.setTimeout(() => {
      suppressClickUntil = Date.now() + 500;
      openNow();
    }, opts.longpressDelay);
  };

  const onPointerMove = (ev: PointerEvent) => {
    if (!longPressTimer || ev.pointerType !== 'touch') return;
    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    if (Math.hypot(dx, dy) > 10) cancelLongPress();
  };

  const onPointerUpCancel = (ev: PointerEvent) => {
    if (ev.pointerType !== 'touch') return;
    cancelLongPress();
  };

  const onClick = (ev: MouseEvent) => {
    if (Date.now() >= suppressClickUntil) return;
    ev.preventDefault();
    ev.stopPropagation();
  };

  const onContextMenu = (ev: MouseEvent) => {
    if (isOpen) ev.preventDefault();
  };

  const onPopoverBeforeToggle = (ev: Event) => {
    const toggleEvent = ev as Event & { newState?: 'open' | 'closed' };

    if (toggleEvent.newState === 'closed') {
      syncClosedPopoverState();
      return;
    }

    if (toggleEvent.newState === 'open') {
      if (canAnchor && !isOpen) applyOffsetCSS(applyAnchorPlacement());
      syncOpenPopoverState();
    }
  };

  const onPopoverToggle = () => {
    if (tip.matches(':popover-open')) {
      internalClosePending = false;
      syncOpenPopoverState();
      return;
    }

    const closedByTooltip = internalClosePending;
    internalClosePending = false;
    syncClosedPopoverState();

    if (!closedByTooltip && hasOpenReason()) {
      scheduleOpen(0);
    }
  };

  const ac = new AbortController();
  const on = <T extends Event>(
    target: EventTarget,
    type: string,
    fn: (event: T) => void,
    opt?: AddEventListenerOptions,
  ) => target.addEventListener(type, fn as EventListener, { ...opt, signal: ac.signal });

  if (!options.manual) {
    on(trigger, 'pointerenter', onTriggerEnter);
    on(trigger, 'pointerleave', onTriggerLeave);
    on(trigger, 'focusin', onFocusIn);
    on(trigger, 'focusout', onFocusOut);
    on(trigger, 'keydown', onKeyDown);
    on(trigger, 'pointerdown', onPointerDown);
    on(trigger, 'pointermove', onPointerMove);
    on(trigger, 'pointerup', onPointerUpCancel);
    on(trigger, 'pointercancel', onPointerUpCancel);
    on(trigger, 'click', onClick);
    on(trigger, 'contextmenu', onContextMenu);

    on(tip, 'pointerenter', onTipEnter);
    on(tip, 'pointerleave', onTipLeave);
    on(tip, 'focusin', onFocusIn);
    on(tip, 'focusout', onFocusOut);
    on(tip, 'keydown', onKeyDown);

    on(document, 'pointerdown', onDocPointerDown, { capture: true });
  }

  if (canPopover) {
    on(tip, 'beforetoggle', onPopoverBeforeToggle);
    on(tip, 'toggle', onPopoverToggle);
  }

  setExpanded(false);
  if (!canPopover) tip.hidden = true;
  scheduleDeferredOffset();

  const cleanup = () => {
    disposed = true;
    window.cancelAnimationFrame(frame);
    window.clearTimeout(fadeTimer);
    clearTimers();
    cancelDeferredOffset();
    removeFallbackPositionListeners();
    ac.abort();

    trigger.classList.remove('vtt-trigger');
    cleanupTriggerAttributes();
    releaseAnchorName();

    tip.style.removeProperty('--_vtt-width');
    tip.style.removeProperty('position-anchor');
    tip.style.removeProperty('position-area');
    tip.style.removeProperty('position-try-fallbacks');
    delete tip.dataset.vttFallback;
    tip.style.removeProperty('left');
    tip.style.removeProperty('top');
    tip.style.removeProperty('translate');

    if (created) {
      tip.remove();
    }
  };

  const update = (next: TooltipBindingValue) => {
    const nextOpts = normalizeBinding(next);
    const nextTriggerAria = options.triggerAria ?? nextOpts.triggerAria;
    if (areNormalizedTooltipOptionsEqual(opts, nextOpts)) {
      return;
    }

    const targetChanged = opts.target !== nextOpts.target;
    const triggerAriaChanged = triggerAria !== nextTriggerAria;
    opts = nextOpts;

    if (targetChanged || triggerAriaChanged) {
      cleanup();
      // The caller keeps the same handle for subsequent updates and teardown.
      bindTooltip(trigger, next, options, state);
      return;
    }

    triggerAria = nextTriggerAria;

    tip.setAttribute('popover', opts.popoverType);
    if (opts.interactive) {
      tip.setAttribute('role', 'dialog');
      if (triggerAria === 'controls') {
        trigger.setAttribute('aria-haspopup', 'dialog');
      }
    } else {
      tip.setAttribute('role', 'tooltip');
      if (triggerAria === 'controls') {
        trigger.setAttribute('aria-haspopup', 'true');
      }
    }

    if (created) {
      tip.dataset.variant = opts.variant;
      tip.textContent = opts.content ?? '';
    }

    if (isOpen) {
      syncOpenPosition();
      return;
    }

    scheduleDeferredOffset();
  };

  const bindingState: State = {
    tip,
    usesAnchorPositioning: canAnchor,
    cleanup,
    update,
    show: openNow,
    hide: closeNow,
    reposition: () => {
      if (isOpen) syncOpenPosition();
    },
  };
  const state = existingState ? Object.assign(existingState, bindingState) : bindingState;
  return state;
}
