<script setup lang="ts">
import { inject, toValue } from 'vue';
import { Card, rowSizeContextKey } from '@/index';

defineProps<{ collapsed?: boolean; contentId?: string }>();
const rowSize = inject(rowSizeContextKey, undefined);
</script>

<template>
  <Card color="outlined" class="docs-table">
    <slot name="header" />
    <div
      v-show="!collapsed"
      :id="contentId"
      class="docs-table-scroll m3-table m3-row-size m3-typo-body-medium"
      :data-size="toValue(rowSize)"
      tabindex="0"
    >
      <slot />
    </div>
  </Card>
</template>

<style scoped>
.docs-table {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-inline-size: 0;
  overflow: clip;
}

.docs-table-scroll {
  min-inline-size: 0;
  margin: 0;
  border: 0;
  border-radius: 0;
  color: var(--md-sys-color-on-surface);
  scrollbar-color: --translucent(var(--md-sys-color-on-surface), 0.35) var(--md-color-container);
}

.docs-table-scroll:focus-visible {
  outline: 2px solid var(--md-sys-color-primary);
  outline-offset: -2px;
}
</style>

<style>
@layer vitepress-defaults {
  /* The Card supplies the perimeter and m3-table supplies the internal dividers. */
  .docs-table-scroll > table > :is(thead, tbody, tfoot) > tr {
    &,
    > :is(th, td) {
      border: 0;
    }
  }
}

/* These rules apply to the native table supplied by either Markdown or a reference component. */
.docs-table-scroll > table {
  display: table;
  overflow: visible;
  margin: 0;
  font: inherit;
}

.docs-table-scroll > table > thead > tr > th {
  background: var(--docs-table-header-bg);
}
</style>
