<script setup lang="ts">
import { provideShape, type M3Shape } from '@/styles/shape';
import { provideRowSize, type RowSize } from '@/styles/rowSize';
import { useElementEnvironment } from '@/internal/elementEnvironment';
import { isNode } from '@/internal/elementEnvironment';

import { computed, inject, nextTick, onUnmounted, provide, shallowRef, useTemplateRef, watch } from 'vue';
import Menu, { type MenuColor } from './Menu.vue';
import { menuContextKey, menuSubmenuContextKey } from './MenuContext';
import { createMenuSafeTriangle, isPointInsideTriangle, type Point, type Triangle } from './menuSafeTriangle';

type MenuSubMenuProps = {
  shape?: M3Shape;
  /** Row size; inherits the nearest row size or defaults to medium. */
  size?: RowSize;
  /** Visual color style of the nested menu surface. Defaults to the parent menu color. */
  color?: MenuColor;

  /** Visualize the safe triangle used by pointer navigation. */
  debugSafeTriangle?: boolean;
};

type MenuExposed = {
  show: (focusFirst?: boolean, source?: HTMLElement) => Promise<void>;
  hide: () => void;
  menuRef: HTMLDivElement | null;
};

const props = defineProps<MenuSubMenuProps>();

const open = defineModel<boolean>('open', { default: false });

defineSlots<{
  /** Trigger content. Usually a MenuItem with submenu state. */
  trigger(props: { open: boolean }): any;

  /** Nested menu content; usually MenuContainer and MenuGap. */
  default(): any;
}>();

const parentMenu = inject(menuContextKey, null);

const wrapperRef = useTemplateRef<HTMLDivElement>('wrapper');
const triggerRef = useTemplateRef<HTMLDivElement>('trigger');
const submenuMenuRef = useTemplateRef<MenuExposed>('submenuMenu');

const resolvedColor = computed(() => props.color ?? parentMenu?.getColor() ?? 'standard');
const safeTriangle = shallowRef<Triangle | null>(null);

let restoringTriggerFocus = false;
let trackingSafeTriangle = false;
let suppressFocusOpenUntil = 0;

const safeTriangleStyle = computed(() => {
  const wrapper = wrapperRef.value;

  if (!props.debugSafeTriangle || !safeTriangle.value || !wrapper) {
    return null;
  }

  const points = [safeTriangle.value.origin, safeTriangle.value.sideStart, safeTriangle.value.sideEnd];
  const wrapperRect = wrapper.getBoundingClientRect();
  const minX = Math.min(...points.map((point) => point.x));
  const maxX = Math.max(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxY = Math.max(...points.map((point) => point.y));
  const width = Math.max(maxX - minX, 1);
  const height = Math.max(maxY - minY, 1);
  const clipPath = `polygon(${points
    .map((point) => `${((point.x - minX) / width) * 100}% ${((point.y - minY) / height) * 100}%`)
    .join(', ')})`;

  return {
    left: `${minX - wrapperRect.left}px`,
    top: `${minY - wrapperRect.top}px`,
    width: `${width}px`,
    height: `${height}px`,
    clipPath,
  };
});

const triggerSelector = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"]';

function focusTrigger() {
  const triggerItem = triggerRef.value?.querySelector<HTMLElement>(triggerSelector);
  triggerItem?.focus();
}

function isHoverPointer(event: PointerEvent) {
  return (event.pointerType || 'mouse') === 'mouse';
}

function onTriggerPointerDown() {
  suppressFocusOpenUntil = performance.now() + 500;
}

let trackingDocument: Document | undefined;

function clearSafeTriangle() {
  safeTriangle.value = null;

  if (!trackingSafeTriangle) {
    return;
  }

  trackingSafeTriangle = false;
  trackingDocument?.removeEventListener('pointermove', onDocumentPointerMove, true);
  trackingDocument = undefined;
}

function closeSubmenu(focusTriggerAfterClose = false) {
  clearSafeTriangle();
  // Native hidePopover may synchronously restore focus to the trigger. That
  // focus event must not reopen a submenu while the browser is still hiding it.
  restoringTriggerFocus = true;
  try {
    submenuMenuRef.value?.hide();
    open.value = false;
  } finally {
    restoringTriggerFocus = false;
  }
  if (focusTriggerAfterClose) {
    void nextTick(() => {
      restoringTriggerFocus = true;
      focusTrigger();
      restoringTriggerFocus = false;
    });
  }
}

const closeSubmenuSelf = () => {
  closeSubmenu();
};

async function openSubmenu(focusFirst = false) {
  const source = triggerRef.value?.querySelector<HTMLElement>(triggerSelector) ?? undefined;
  if (source?.matches(':disabled, [aria-disabled="true"]')) return;
  parentMenu?.closeSubmenus(closeSubmenuSelf);

  if (submenuMenuRef.value) {
    await submenuMenuRef.value.show(focusFirst, source);
    return;
  }

  open.value = true;
}

function isWithinWrapper(target: EventTarget | null) {
  return isNode(target) && wrapperRef.value?.contains(target);
}

function createSafeTriangle(origin: Point) {
  const submenuMenu = submenuMenuRef.value?.menuRef;

  if (!submenuMenu || !submenuMenu.matches(':popover-open')) {
    return null;
  }

  return createMenuSafeTriangle(origin, submenuMenu.getBoundingClientRect());
}

function updatePreviewTriangle(event: PointerEvent) {
  if (trackingSafeTriangle || !open.value) {
    return;
  }

  safeTriangle.value = createSafeTriangle({
    x: event.clientX,
    y: event.clientY,
  });
}

function onDocumentPointerMove(event: PointerEvent) {
  if (isWithinWrapper(event.target)) {
    clearSafeTriangle();
    return;
  }

  const triangle = safeTriangle.value;

  if (!triangle) {
    closeSubmenu();
    return;
  }

  if (
    isPointInsideTriangle(
      {
        x: event.clientX,
        y: event.clientY,
      },
      triangle,
    )
  ) {
    return;
  }

  closeSubmenu();
}

function activateSafeTriangle(origin: Point) {
  const triangle = createSafeTriangle(origin);

  if (!triangle) {
    clearSafeTriangle();
    return false;
  }

  safeTriangle.value = triangle;

  if (trackingSafeTriangle) {
    return true;
  }

  trackingSafeTriangle = true;
  trackingDocument = wrapperRef.value?.ownerDocument;
  trackingDocument?.addEventListener('pointermove', onDocumentPointerMove, true);

  return true;
}

function onPointerEnter(event: PointerEvent) {
  if (!isHoverPointer(event)) {
    return;
  }

  clearSafeTriangle();
  void openSubmenu();
}

function onPointerLeave(event: PointerEvent) {
  if (!isHoverPointer(event)) {
    return;
  }

  if (isWithinWrapper(event.relatedTarget)) {
    return;
  }

  if (
    open.value &&
    activateSafeTriangle({
      x: event.clientX,
      y: event.clientY,
    })
  ) {
    return;
  }

  closeSubmenu();
}

function onFocusIn() {
  if (restoringTriggerFocus) return;

  if (performance.now() < suppressFocusOpenUntil) {
    return;
  }

  void openSubmenu();
}

function onFocusOut(event: FocusEvent) {
  if (isWithinWrapper(event.relatedTarget)) {
    return;
  }

  closeSubmenu();
}

function onTriggerClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null;

  if (!target || !target.closest(triggerSelector)) {
    return;
  }

  event.preventDefault();
  void openSubmenu(true);
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (!['ArrowRight', 'Enter', ' '].includes(event.key)) {
    return;
  }

  event.preventDefault();
  void openSubmenu(true);
}

watch(
  open,
  (nextOpen) => {
    if (nextOpen) {
      parentMenu?.closeSubmenus(closeSubmenuSelf);
      return;
    }

    clearSafeTriangle();
  },
  {
    flush: 'post',
  },
);

const unregisterSubmenu = parentMenu?.registerSubmenu(closeSubmenuSelf);

provide(menuSubmenuContextKey, {
  close: () => {
    closeSubmenu();
  },
  closeAndFocusTrigger: () => {
    closeSubmenu(true);
  },
  focusTrigger,
});

onUnmounted(() => {
  clearSafeTriangle();
  unregisterSubmenu?.();
});
useElementEnvironment(wrapperRef, () => clearSafeTriangle);
provideRowSize(() => props.size);
provideShape(() => props.shape);
</script>

<template>
  <div
    ref="wrapper"
    role="none"
    class="m3-menu-submenu"
    data-scope="menu"
    data-part="submenu"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    :onPointermove="props.debugSafeTriangle ? updatePreviewTriangle : undefined"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
  >
    <div
      ref="trigger"
      role="none"
      class="m3-menu-submenu-trigger"
      @pointerdown="onTriggerPointerDown"
      @click="onTriggerClick"
      @keydown="onTriggerKeydown"
    >
      <slot name="trigger" :open="open" />
    </div>

    <div v-if="safeTriangleStyle" aria-hidden="true" class="m3-menu-submenu-safe-triangle" :style="safeTriangleStyle" />

    <Menu ref="submenuMenu" v-model:open="open" :color="resolvedColor" data-submenu="true">
      <slot />
    </Menu>
  </div>
</template>
