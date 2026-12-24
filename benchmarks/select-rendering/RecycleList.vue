<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { useDynamicScroller } from 'vue-virtual-scroller';
import type { SelectListSlot } from '@/composables/selectTypes';
import type { SelectOption } from '@/components/Select/Select.vue';
import SelectItem from '@/components/Select/SelectItem.vue';

const { list } = defineProps<{ list: SelectListSlot }>();
const slots = defineSlots<{
  optionLeading(props: { option: SelectOption; selected: boolean }): any;
  optionTrailing(props: { option: SelectOption; selected: boolean }): any;
}>();

const root = shallowRef<HTMLElement>();
const entries = computed(() => list.entries);
const scrollParent = computed(() => list.scrollElement);
const { visiblePool, totalSize, getViewStyle, vDynamicScrollerItem, scrollToItem, ready } = useDynamicScroller({
  el: root,
  items: entries,
  keyField: (entry: SelectListSlot['entries'][number]) => entry.option.value,
  minItemSize: 48,
  buffer: 240,
  pageMode: true,
  scrollParent,
});

watch(
  [scrollParent, ready],
  ([element, initialized], _, onCleanup) => {
    if (!element || !initialized) return;
    const register = list.setScrollToIndex;
    // Measurements above the destination can push it below the viewport.
    // Keep correcting only while the scroll position is still ours.
    let destination: number | undefined;
    let alignedTop: number;
    const align = (index: number) => {
      if (index === entries.value.length - 1) element.scrollTop = element.scrollHeight;
      else scrollToItem(index, { align: 'nearest' });
      destination = index;
      alignedTop = element.scrollTop;
    };

    const stop = watch(
      [entries, totalSize],
      ([items], [previous]) => {
        if (destination === undefined) return;

        if (items !== previous || element.scrollTop !== alignedTop) {
          destination = undefined;
          return;
        }

        align(destination);
      },
      { flush: 'post' },
    );

    register(align);
    onCleanup(() => {
      stop();
      register(undefined);
    });
  },
  { flush: 'post' },
);
</script>

<template>
  <div ref="root" class="spacer" :style="{ height: totalSize + 'px' }" role="presentation">
    <div
      v-for="view in visiblePool"
      :key="view.id"
      v-dynamic-scroller-item="{ view }"
      class="row"
      :style="getViewStyle(view)"
      role="presentation"
    >
      <SelectItem :index="view.index" :option="view.item.option">
        <template v-if="slots.optionLeading" #leading="slotProps">
          <slot name="optionLeading" v-bind="slotProps" />
        </template>
        <template v-if="slots.optionTrailing" #trailing="slotProps">
          <slot name="optionTrailing" v-bind="slotProps" />
        </template>
      </SelectItem>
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

.row {
  inline-size: 100%;
}
</style>
