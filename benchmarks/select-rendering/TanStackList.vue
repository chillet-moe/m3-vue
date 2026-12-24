<script setup lang="ts">
import { computed, watch } from 'vue';
import { useVirtualizer } from '@tanstack/vue-virtual';
import type { SelectListSlot } from '@/composables/selectTypes';
import type { SelectOption } from '@/components/Select/Select.vue';
import SelectItem from '@/components/Select/SelectItem.vue';

const { list } = defineProps<{ list: SelectListSlot }>();
const slots = defineSlots<{
  optionLeading(props: { option: SelectOption; selected: boolean }): any;
  optionTrailing(props: { option: SelectOption; selected: boolean }): any;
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
      estimateSize: (index: number) => (options[index]!.option.supportingText ? 64 : 48),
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
  <div class="spacer" :style="{ height: virtualizer.getTotalSize() + 'px' }" role="presentation">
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
          <template v-if="slots.optionLeading" #leading="slotProps">
            <slot name="optionLeading" v-bind="slotProps" />
          </template>
          <template v-if="slots.optionTrailing" #trailing="slotProps">
            <slot name="optionTrailing" v-bind="slotProps" />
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
