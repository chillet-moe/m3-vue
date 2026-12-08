import type { NormalizedTooltipOptions, Placement, TooltipBindingValue, TooltipTriggerAriaMode } from './types';

let uid = 0;
export type PhysicalPlacement = 'top' | 'bottom' | 'left' | 'right';

function isEl(value: unknown): value is HTMLElement {
  return Boolean(value) && typeof value === 'object' && (value as Node).nodeType === 1;
}

export function normalizeBinding(binding: TooltipBindingValue): NormalizedTooltipOptions {
  const defaults: NormalizedTooltipOptions = {
    placement: 'top',
    offset: '0.25rem',
    interactive: true,
    popoverType: 'hint',
    openDelay: 60,
    closeDelay: 80,
    longpressDelay: 450,
    animDuration: 120,
    variant: 'plain',
    triggerAria: 'controls',
  };

  if (typeof binding === 'string') {
    return { ...defaults, target: binding };
  }

  if (isEl(binding)) {
    return { ...defaults, target: binding };
  }

  return { ...defaults, ...binding };
}

function isSameTarget(a: NormalizedTooltipOptions['target'], b: NormalizedTooltipOptions['target']) {
  return a === b;
}

export function areNormalizedTooltipOptionsEqual(a: NormalizedTooltipOptions, b: NormalizedTooltipOptions) {
  return (
    isSameTarget(a.target, b.target) &&
    a.content === b.content &&
    a.placement === b.placement &&
    a.offset === b.offset &&
    a.interactive === b.interactive &&
    a.popoverType === b.popoverType &&
    a.openDelay === b.openDelay &&
    a.closeDelay === b.closeDelay &&
    a.longpressDelay === b.longpressDelay &&
    a.animDuration === b.animDuration &&
    a.variant === b.variant &&
    a.triggerAria === b.triggerAria
  );
}

function isZeroOffset(offset: string) {
  return /^0(?:\.0+)?(?:[a-z%]+)?$/i.test(offset.trim());
}

export function placementToTranslate(placement: Placement, offset: string) {
  if (isZeroOffset(offset)) {
    return '';
  }

  if (placement.startsWith('top')) {
    return `0 calc(-1 * ${offset})`;
  }

  if (placement.startsWith('bottom')) {
    return `0 ${offset}`;
  }

  if (placement === 'left' || placement.startsWith('start')) {
    return `calc(-1 * ${offset}) 0`;
  }

  return `${offset} 0`;
}

export function supportsAnchorPositioning() {
  return (
    typeof CSS !== 'undefined' && CSS.supports?.('position-anchor: --a') && CSS.supports?.('position-area: block-start')
  );
}

export function supportsPopover(el: HTMLElement) {
  return (
    typeof (el as HTMLElement & { showPopover?: unknown }).showPopover === 'function' &&
    typeof (el as HTMLElement & { hidePopover?: unknown }).hidePopover === 'function'
  );
}

export function getTipFromTarget(
  target: string | HTMLElement | undefined,
  document: Document = globalThis.document,
): HTMLElement | null {
  if (!target) return null;
  if (typeof target === 'string') return document.querySelector(target) as HTMLElement | null;
  return target;
}

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;

type ResolvedPlacement = { side: PhysicalPlacement; align?: PhysicalPlacement };

export function resolvePlacement(anchor: HTMLElement, placement: Placement): ResolvedPlacement {
  if (placement === 'left' || placement === 'right') return { side: placement };
  const { direction, writingMode } = anchor.ownerDocument.defaultView!.getComputedStyle(anchor);
  const vertical = writingMode.startsWith('vertical') || writingMode.startsWith('sideways');
  const blockStart = vertical ? (writingMode.endsWith('-lr') ? 'left' : 'right') : 'top';
  let inlineStart: PhysicalPlacement = vertical ? 'top' : 'left';
  if ((direction === 'rtl') !== (writingMode === 'sideways-lr')) inlineStart = opposite[inlineStart];

  const edges = {
    top: blockStart,
    bottom: opposite[blockStart],
    start: inlineStart,
    end: opposite[inlineStart],
  } as const;
  const [side, alignment] = placement.split('-') as (keyof typeof edges)[];
  // Popover's lateral placements span toward the named block edge.
  const align = alignment && (side === 'start' || side === 'end' ? opposite[edges[alignment]] : edges[alignment]);
  return { side: edges[side], align };
}

export function readFallbackPosition(
  tip: HTMLElement,
  anchor: HTMLElement,
  { side: resolvedPlacement, align }: ResolvedPlacement,
  offset = '0px',
) {
  const gap = 10;
  const pad = 8;

  const r = anchor.getBoundingClientRect();
  let tr = tip.getBoundingClientRect();

  const vw = anchor.ownerDocument.defaultView!.innerWidth;
  const vh = anchor.ownerDocument.defaultView!.innerHeight;

  let nextPlacement = resolvedPlacement;
  if (resolvedPlacement === 'left' || resolvedPlacement === 'right') {
    const left = r.left - gap - pad;
    const right = vw - r.right - gap - pad;
    const available = resolvedPlacement === 'left' ? left : right;
    if (tr.width > available) {
      const widerSide = left === right ? resolvedPlacement : left > right ? 'left' : 'right';
      nextPlacement = widerSide;
      const width = Math.max(left, right);
      if (tr.width > width) {
        // Reflow before aligning the multiline box on the cross axis.
        tip.style.setProperty('--_vtt-width', `max(0px, calc(${width}px - ${offset}))`);
        tr = tip.getBoundingClientRect();
      }
    }
  } else if (nextPlacement === 'top' && r.top - tr.height - gap < pad) nextPlacement = 'bottom';
  else if (nextPlacement === 'bottom' && r.bottom + tr.height + gap > vh - pad) nextPlacement = 'top';

  const alignedX =
    align === 'left' ? r.left : align === 'right' ? r.right - tr.width : r.left + (r.width - tr.width) / 2;
  const alignedY =
    align === 'top' ? r.top : align === 'bottom' ? r.bottom - tr.height : r.top + (r.height - tr.height) / 2;

  const tryPlace = (p: PhysicalPlacement) => {
    let x = 0;
    let y = 0;

    if (p === 'top') {
      x = alignedX;
      y = r.top - tr.height - gap;
    } else if (p === 'bottom') {
      x = alignedX;
      y = r.bottom + gap;
    } else if (p === 'left') {
      x = r.left - tr.width - gap;
      y = alignedY;
    } else {
      x = r.right + gap;
      y = alignedY;
    }

    return {
      x: clamp(x, pad, vw - tr.width - pad),
      y: clamp(y, pad, vh - tr.height - pad),
    };
  };

  const { x, y } = tryPlace(nextPlacement);

  return { x, y, placement: nextPlacement };
}

function addTokenAttr(el: HTMLElement, name: string, token: string) {
  const tokens = new Set((el.getAttribute(name) ?? '').split(/\s+/).filter(Boolean));
  tokens.add(token);
  el.setAttribute(name, Array.from(tokens).join(' '));
}

function removeTokenAttr(el: HTMLElement, name: string, token: string) {
  const tokens = (el.getAttribute(name) ?? '').split(/\s+/).filter((item) => item && item !== token);

  if (tokens.length > 0) {
    el.setAttribute(name, tokens.join(' '));
    return;
  }

  el.removeAttribute(name);
}

export function ensureTipElement(
  opts: NormalizedTooltipOptions,
  trigger: HTMLElement,
  triggerAria: TooltipTriggerAriaMode = 'controls',
) {
  const document = trigger.ownerDocument;
  let tip = getTipFromTarget(opts.target, document);
  const created = !tip;

  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'm3-tooltip vtt-popover';
    tip.dataset.scope = 'tooltip';
    tip.dataset.part = 'root';
    tip.dataset.variant = opts.variant;
    tip.textContent = opts.content ?? '';
    document.body.appendChild(tip);
  }

  if (!tip.hasAttribute('popover')) {
    tip.setAttribute('popover', opts.popoverType);
  }

  tip.classList.add('vtt-popover');

  if (opts.interactive) {
    tip.setAttribute('role', 'dialog');
  } else {
    tip.setAttribute('role', 'tooltip');
  }

  if (!tip.id) tip.id = `vtt-${++uid}`;
  const cleanupTriggerAttributes = () => {
    if (triggerAria === 'controls') {
      trigger.removeAttribute('aria-controls');
      trigger.removeAttribute('aria-expanded');
      trigger.removeAttribute('aria-haspopup');
      return;
    }

    if (triggerAria === 'describedby') {
      removeTokenAttr(trigger, 'aria-describedby', tip.id);
    }
  };

  if (triggerAria === 'controls') {
    trigger.setAttribute('aria-haspopup', opts.interactive ? 'dialog' : 'true');
    trigger.setAttribute('aria-controls', tip.id);
  } else if (triggerAria === 'describedby') {
    addTokenAttr(trigger, 'aria-describedby', tip.id);
  }

  trigger.classList.add('vtt-trigger');

  return { tip, created, cleanupTriggerAttributes };
}
