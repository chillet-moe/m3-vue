<script setup lang="ts">
import { computed, watch } from 'vue';
import { useVirtualizer } from '@tanstack/vue-virtual';
import type { SelectListSlot } from '@/composables/selectTypes';
import type { SelectOption } from './Select.vue';
import SelectItem from './SelectItem.vue';

const { list } = defineProps<{ list: SelectListSlot }>();
const slots = defineSlots<{
  leading(props: { option: SelectOption; selected: boolean }): any;
  trailing(props: { option: SelectOption; selected: boolean }): any;
}>();

const entries = computed(() => list.entries);
const scrollElement = computed(() => list.scrollElement);
const scrollMargin = computed(() => {
  const element = scrollElement.value;
  return element ? parseFloat(getComputedStyle(element).paddingTop) : 0;
});
const virtualizer = useVirtualizer(
  computed(() => {
    const options = entries.value;
    return {
      count: options.length,
      getScrollElement: () => scrollElement.value ?? null,
      scrollMargin: scrollMargin.value,
      // Approximate medium rows until TanStack measures the actual content and density.
      estimateSize: (index: number) => (options[index]!.option.supportingText ? 62 : 48),
      getItemKey: (index: number) => options[index]!.option.value,
      overscan: 5,
    };
  }),
);

watch(
  scrollElement,
  (element, _, onCleanup) => {
    if (!element) return;
    const register = list.setScrollToIndex;
    register((index) => virtualizer.value.scrollToIndex(index));
    onCleanup(() => register(undefined));
  },
  { immediate: true, flush: 'post' },
);

const rows = computed(() => virtualizer.value.getVirtualItems());
const vMeasure = {
  mounted: (element: HTMLElement) => virtualizer.value.measureElement(element),
  unmounted: () => virtualizer.value.measureElement(null),
};
</script>

<template>
  <div class="spacer" data-part="options" :style="{ height: virtualizer.getTotalSize() + 'px' }" role="presentation">
    <!-- Move the contiguous window as a unit so actual row heights determine their spacing. -->
    <div
      v-if="rows.length"
      class="window"
      :style="{ transform: `translateY(${rows[0]!.start - scrollMargin}px)` }"
      role="presentation"
    >
      <div
        v-for="row in rows"
        :key="entries[row.index]!.option.value"
        v-measure
        :data-index="row.index"
        role="presentation"
      >
        <SelectItem :index="row.index" :option="entries[row.index]!.option">
          <template v-if="slots.leading" #leading="slotProps">
            <slot name="leading" v-bind="slotProps" />
          </template>
          <template v-if="slots.trailing" #trailing="slotProps">
            <slot name="trailing" v-bind="slotProps" />
          </template>
        </SelectItem>
      </div>
    </div>
  </div>
</template>

<style scoped>
.spacer {
  position: relative;
  inline-size: 100%;
  flex: none;
  overflow-anchor: none;
}

.window {
  position: absolute;
  inset-block-start: 0;
  inset-inline: 0;
}
</style>
