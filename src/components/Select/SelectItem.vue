<script setup lang="ts">
import { computed, inject, useSlots, shallowRef, toValue } from 'vue';
import { rowSizeContextKey } from '@/styles/rowSize';
import MenuItem from '@/components/Menu/MenuItem.vue';
import Icon from '@/components/Icon/Icon.vue';
import type { SelectOption } from './Select.vue';
import { selectItemContextKey } from './SelectItemContext';

export type SelectItemProps = {
  /** Index in the list slot's filtered entries, not the source options array. */
  index: number;
  /** Retains row content during filtering leave transitions; key rows by option.value. */
  option: SelectOption;
};
const { option, index } = defineProps<SelectItemProps>();
const context = inject(selectItemContextKey);
if (!context) throw new Error('SelectItem must be rendered inside Select or Combobox.');
const rowSize = inject(rowSizeContextKey, undefined);
const { reveal: vReveal, activeIndex, externalWindow } = context;
const revealed = shallowRef(false);
function reveal() {
  revealed.value = true;
}

// A 24rem menu holds up to 16 dense rows. Mount the first page and keyboard
// destination synchronously, then keep each row once it approaches the scrollport.
const pageRows = 16;
const visible = computed<boolean>(
  (previous) =>
    previous ||
    externalWindow.value ||
    revealed.value ||
    index < pageRows ||
    Math.abs(activeIndex.value - index) < pageRows,
);

const slots = useSlots();
const showSelectedIcon = context.showSelectedIcon;
const selected = computed(() => context.isOptionSelected(option));
const optionProps = context.useOptionProps(
  () => index,
  () => option,
);
defineSlots<{
  default(props: { option: SelectOption; selected: boolean }): any;
  leading(props: { option: SelectOption; selected: boolean }): any;
  trailing(props: { option: SelectOption; selected: boolean }): any;
}>();
</script>

<template>
  <div
    v-if="!visible"
    v-reveal="reveal"
    :data-size="toValue(rowSize)"
    class="m3-row-size m3-select-placeholder"
    :data-supporting="option.supportingText ? '' : undefined"
    aria-hidden="true"
  />
  <MenuItem
    v-else
    :key="option.value"
    v-bind="optionProps()"
    role="option"
    :tabindex="-1"
    :aria-disabled="Boolean(option.disabled)"
    class="m3-select-option"
    data-scope="select"
    data-part="option"
    :data-has-option-leading="option.leadingIcon || slots.leading ? 'true' : undefined"
    :data-show-selected-icon="showSelectedIcon ? 'true' : undefined"
    :disabled="option.disabled"
    :label="option.label"
    :selected="selected"
    :close-on-select="false"
  >
    <template v-if="showSelectedIcon || option.leadingIcon || slots.leading" #leading>
      <span class="m3-select-option-leading-content" data-part="option-leading-content">
        <span v-if="showSelectedIcon" class="m3-select-option-check" data-part="option-check" aria-hidden="true">
          <Icon name="check" />
        </span>

        <span
          v-if="option.leadingIcon || slots.leading"
          class="m3-select-option-icon"
          data-part="option-icon"
          aria-hidden="true"
        >
          <slot name="leading" :option="option" :selected="false">
            <Icon v-if="option.leadingIcon" :name="option.leadingIcon" />
          </slot>
        </span>
      </span>
    </template>

    <template v-if="slots.default" #default>
      <slot :option="option" :selected="selected">{{ option.label }}</slot>
    </template>

    <template v-if="option.supportingText" #supporting>
      {{ option.supportingText }}
    </template>

    <template v-if="slots.trailing" #trailing>
      <slot name="trailing" :option="option" :selected="selected" />
    </template>

    <template v-else-if="option.trailingText" #trailingText>
      {{ option.trailingText }}
    </template>
  </MenuItem>
</template>
