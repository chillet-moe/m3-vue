<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { initStateLayer } from '@chillet/m3-vue';

const surface = useTemplateRef<HTMLElement>('surface');
let release: (() => void) | undefined;
onMounted(() => {
  if (surface.value) release = initStateLayer(surface.value.ownerDocument);
});
onBeforeUnmount(() => release?.());
</script>

<template>
  <div style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap">
    <div
      class="m3-state-layer"
      ref="surface"
      role="group"
      aria-label="Nested state layers"
      style="
        width: 220px;
        height: 120px;
        border: 1px solid var(--md-sys-color-outline);
        border-radius: var(--md-sys-shape-corner-medium);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        cursor: var(--md-cursor-action);
        user-select: none;
      "
    >
      <span>Outer</span>
      <button
        class="m3-state-layer"
        type="button"
        style="
          width: 72px;
          height: 40px;
          border: 1px solid var(--md-sys-color-primary);
          border-radius: var(--md-sys-shape-corner-full);
          background: var(--md-sys-color-primary-container);
          color: var(--md-sys-color-on-primary-container);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: var(--md-cursor-action);
          user-select: none;
          font-size: 0.85em;
        "
      >
        Inner
      </button>
    </div>
  </div>
</template>
