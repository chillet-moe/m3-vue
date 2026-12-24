<script setup lang="ts">
import { computed, onBeforeUnmount, useTemplateRef } from 'vue';
import { Virtualizer, type VirtualizerHandle } from 'virtua/vue';
import type { SelectListSlot } from '@/composables/selectTypes';
import type { SelectOption } from '@/components/Select/Select.vue';
import SelectItem from '@/components/Select/SelectItem.vue';

const { list } = defineProps<{ list: SelectListSlot }>();
const slots = defineSlots<{
  optionLeading(props: { option: SelectOption; selected: boolean }): any;
  optionTrailing(props: { option: SelectOption; selected: boolean }): any;
}>();

const virtualizer = useTemplateRef<VirtualizerHandle>('virtualizer');
const scrollElement = computed(() => list.scrollElement);
const startMargin = computed(() => {
  const element = scrollElement.value;
  return element ? parseFloat(getComputedStyle(element).paddingTop) : 0;
});

// Registration immediately reveals the active option. Virtua attaches its scroll
// driver after mount, so wait for the first viewport measurement.
function registerNavigation() {
  const view = virtualizer.value!;
  list.setScrollToIndex((index) => view.scrollToIndex(index, { align: 'nearest' }));
}

onBeforeUnmount(() => list.setScrollToIndex(undefined));
</script>

<template>
  <Virtualizer
    ref="virtualizer"
    v-slot="{ item, index }"
    :data="list.entries"
    :scroll-ref="scrollElement"
    :start-margin="startMargin"
    data-part="options"
    @resize.once="registerNavigation"
  >
    <SelectItem :key="item.option.value" :index="index" :option="item.option">
      <template v-if="slots.optionLeading" #leading="slotProps">
        <slot name="optionLeading" v-bind="slotProps" />
      </template>
      <template v-if="slots.optionTrailing" #trailing="slotProps">
        <slot name="optionTrailing" v-bind="slotProps" />
      </template>
    </SelectItem>
  </Virtualizer>
</template>
