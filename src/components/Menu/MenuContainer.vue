<script setup lang="ts">
import { useTemplateRef } from 'vue';

defineProps<{
  /** Limit the group's height and scroll its items inside the rounded border. */
  scrollable?: boolean;
}>();

const scrollElement = useTemplateRef<HTMLDivElement>('scrollport');
defineExpose({ scrollElement });

defineSlots<{
  /** Menu section content, such as labels, items, and dividers. */
  default(): any;
}>();
</script>

<template>
  <div
    role="presentation"
    class="m3-menu-container"
    :class="{ 'm3-menu-container-scrollable': scrollable }"
    data-scope="menu"
    data-part="container"
  >
    <div v-if="scrollable" ref="scrollport" class="m3-menu-scrollport" data-part="scrollport">
      <slot />
    </div>
    <slot v-else />
  </div>
</template>
