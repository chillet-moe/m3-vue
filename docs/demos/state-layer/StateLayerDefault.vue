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
  <button
    class="m3-state-layer"
    ref="surface"
    type="button"
    style="
      width: 200px;
      height: 100px;
      border: 1px solid var(--md-sys-color-outline);
      border-radius: var(--md-sys-shape-corner-full);
      background: var(--md-sys-color-primary-container);
      color: var(--md-sys-color-on-primary-container);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: var(--md-cursor-action);
      user-select: none;
    "
  >
    Click Me
  </button>
</template>
