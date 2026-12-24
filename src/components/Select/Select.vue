<script setup lang="ts">
import { vFocusRing } from '@/directives/FocusRing';
import { provideShape, type M3Shape } from '@/styles/shape';
import { vStateLayer } from '@/components/StateLayer/state-layer';
import { isHTMLElement } from '@/internal/elementEnvironment';

import {
  TransitionGroup,
  computed,
  inject,
  nextTick,
  provide,
  unref,
  onBeforeUnmount,
  ref,
  useAttrs,
  useId,
  useSlots,
  watch,
} from 'vue';
import Icon from '@/components/Icon/Icon.vue';
import Menu, { type MenuColor } from '@/components/Menu/Menu.vue';
import MenuContainer from '@/components/Menu/MenuContainer.vue';
import SelectItem from './SelectItem.vue';
import { selectContextKey } from './SelectContext';
import { selectItemContextKey } from './SelectItemContext';
import type { SelectListSlot, UseSelectOptionValue } from '@/composables/selectTypes';
import {
  useFieldLabelClearanceStyle,
  useFieldSize,
  useFieldLabelBehavior,
  type FieldLabelBehavior,
} from '@/components/TextField/FieldContext';
import TextField, { type TextFieldSize } from '@/components/TextField/TextField.vue';
import { useSelect } from '@/composables/useSelect';
import { acquireAnchorName } from '@/internal/anchorName';
import { startMenuPressDrag } from '@/internal/menuPressDrag';
import { useM3Locale } from '@/locales/context';

export type SelectOptionValue = UseSelectOptionValue;

export type SelectOption = {
  /** User-facing label rendered in the trigger and menu item. */
  label: string;

  /** Unique, stable string or finite numeric identifier submitted for this option. */
  value: SelectOptionValue;

  /** Disables selecting the option. */
  disabled?: boolean;

  /** Optional supporting text shown in the menu item. */
  supportingText?: string;

  /** Optional leading Material Symbol name. */
  leadingIcon?: string;

  /** Optional trailing supporting text shown in the menu item. */
  trailingText?: string;
};

export type SelectModelValue = SelectOptionValue | SelectOptionValue[] | undefined;

export type SelectProps = {
  /** Corner style; inherits the shared shape default. */
  shape?: M3Shape;
  /** Floating label, or accessible-name fallback in external mode. Otherwise supply an external label or ARIA name. */
  label?: string;

  /** Floating label or externally arranged visible label; label remains an accessible-name fallback. */
  labelBehavior?: FieldLabelBehavior;

  /** Show the external label on hover or focus. Inherits the field default. */
  labelTooltip?: boolean;

  /** Optional explicit id for the trigger element. */
  id?: string;

  /** Selectable options rendered in the menu. */
  options: SelectOption[];

  /** Consumer-owned search results bypass local filtering. */
  filterMode?: 'local' | 'external';
  /** Resolve selected values absent from current results; reactive caches are supported. */
  resolveLabel?: (value: SelectOptionValue) => string | undefined;

  /** Supporting text shown below the field when not in error state. */
  supportingText?: string;

  /** Error text shown below the field. When provided, field is invalid. */
  error?: string;

  /** Whether the control is disabled. */
  disabled?: boolean;

  /** Whether the control is required. */
  required?: boolean;

  /** Name used for the selected values during form submission. */
  name?: string;

  /** Placeholder shown when nothing is selected. */
  placeholder?: string;

  /** The trigger height. Matches the 32px, 40px, and 56px TextField and Button sizes. */
  size?: TextFieldSize;

  /** CSS length reserved at block-start for the floating label. Overrides FieldContext. */
  labelClearance?: string;

  /** Enables multi-select behavior. */
  multiple?: boolean;

  /** Show selected checkmarks; inherits Select defaults, then falls back to true. */
  showSelectedIcon?: boolean;

  /** Shows a trailing button that clears the current selection. */
  clearable?: boolean;

  /** Accessible label for the clear button. */
  clearLabel?: string;

  /** Visual color style of the dropdown menu. */
  menuColor?: MenuColor;

  /** Separator used when showing multiple selected labels. */
  displaySeparator?: string;

  /** Enables typing in the field to filter the option collection. */
  filterable?: boolean;

  /** Placeholder shown in the field while filtering. */
  filterPlaceholder?: string;

  /** Message shown when filtering returns no matching options. */
  filterNoResultsText?: string;
};

type SelectExposed = {
  show: (focusFirst?: boolean, source?: HTMLElement) => Promise<void>;
  hide: () => void;
  toggle: () => void;
  menuRef?: HTMLDivElement;
};

type TextFieldExposed = {
  rootEl?: HTMLDivElement;
  containerEl?: HTMLDivElement;
  el?: HTMLInputElement | HTMLTextAreaElement;
  focus: () => void;
  blur: () => void;
  select: () => void;
};

const attrs = useAttrs();
const slots = useSlots();
const generatedId = useId();

const props = withDefaults(defineProps<SelectProps>(), {
  label: undefined,
  labelTooltip: undefined,
  id: undefined,
  supportingText: undefined,
  error: undefined,
  disabled: false,
  required: false,
  name: undefined,
  placeholder: undefined,
  size: undefined,
  labelClearance: undefined,
  multiple: false,
  showSelectedIcon: undefined,
  clearable: false,
  clearLabel: undefined,
  menuColor: undefined,
  displaySeparator: ', ',
  filterable: false,
  filterPlaceholder: undefined,
  filterNoResultsText: undefined,
});

const defaults = inject(selectContextKey, undefined);
const showSelectedIcon = computed(() => props.showSelectedIcon ?? unref(defaults?.showSelectedIcon) ?? true);

const effectiveSize = useFieldSize(() => props.size);
const labelBehavior = useFieldLabelBehavior(() => props.labelBehavior);
const labelClearanceStyle = useFieldLabelClearanceStyle(() => props.labelClearance, labelBehavior);

const localeContext = useM3Locale();
const messages = computed(() => localeContext.messages.value);
const clearLabel = computed(() => props.clearLabel ?? messages.value.select.clearSelection);
const filterPlaceholder = computed(() => props.filterPlaceholder ?? messages.value.select.filterOptions(props.label));
const filterNoResultsText = computed(() => props.filterNoResultsText ?? messages.value.select.noMatchingOptions);

const emit = defineEmits<{
  change: [value: SelectModelValue];
  focus: [event: FocusEvent];
  blur: [event: FocusEvent];
  /** Fired after the dropdown menu's visual exit finishes. */
  closed: [];
}>();

defineSlots<{
  list(props: SelectListSlot): any;
  leading(): any;
  prefix(): any;
  suffix(): any;
  trailing(): any;
  optionLeading(props: { option: SelectOption; selected: boolean }): any;
  optionTrailing(props: { option: SelectOption; selected: boolean }): any;
}>();

const modelValue = defineModel<SelectModelValue>();
const query = defineModel<string>('query', { default: '' });
const open = defineModel<boolean>('open', { default: false });

const triggerRef = ref<HTMLElement>();
const menuRef = ref<SelectExposed>();
const textFieldRef = ref<TextFieldExposed>();
const containerRef = ref<InstanceType<typeof MenuContainer>>();
const anchorName = `--m3-select-anchor-${generatedId}`;
let releaseAnchorName: (() => void) | undefined;
let cleanupPressDrag: (() => void) | undefined;
let reopenAfterHeldClick = false;

const triggerId = computed(() => {
  return props.id ?? `m3-select-${generatedId}`;
});

const menuId = computed(() => {
  return `${triggerId.value}-menu`;
});

const hasLeading = computed(() => {
  return Boolean(slots.leading);
});

const isDisabled = () => props.disabled || textFieldRef.value?.el?.matches(':disabled') === true;

// An empty query can also be an intentional edit (for example, deleting the selected label).
const hasEditedFilter = ref(false);
const closingFilter = ref<string>();
// Keep the current results mounted until the popover finishes its exit.
const renderList = ref(open.value);
const queryFromClosingMenu = computed(() => closingFilter.value !== undefined && query.value === closingFilter.value);
const filterQuery = computed({
  get() {
    // Navigation reads synchronously on open. A controlled query may still contain
    // the previous edit until the parent processes update:query.
    return queryFromClosingMenu.value && open.value ? '' : query.value;
  },
  set(value: string) {
    query.value = value;
  },
});

watch([open, queryFromClosingMenu], ([isOpen, hasClosingQuery], [wasOpen]) => {
  if (isOpen) renderList.value = true;
  if (wasOpen && !isOpen) {
    closingFilter.value = !props.multiple && hasEditedFilter.value ? query.value : undefined;
    hasEditedFilter.value = false;
  } else if (!hasClosingQuery) {
    closingFilter.value = undefined;
  } else if (isOpen && !wasOpen) {
    query.value = '';
  }
});

const select = useSelect({
  options: () => props.options,
  multiple: () => props.multiple,
  filterable: () => props.filterable,
  disabled: () => props.disabled,
  displaySeparator: () => props.displaySeparator,
  locale: () => localeContext.locale.value,
  modelValue,
  open,
  onChange: (value) => emit('change', value),
  onClosed: () => emit('closed'),
  query: filterQuery,
  scrollElement: () => containerRef.value?.scrollElement ?? undefined,
  id: () => menuId.value,
  filterMode: () => props.filterMode ?? 'local',
  resolveLabel: (value) => props.resolveLabel?.(value),
  focus: () => textFieldRef.value?.focus(),
  blur: () => textFieldRef.value?.blur(),
  showMenu: () => {
    if (!isDisabled()) void menuRef.value?.show(false, triggerRef.value);
  },
  hideMenu: () => menuRef.value?.hide(),
});

const validationMessage = ref('');
const missingSelection = computed(() => props.required && !props.disabled && !select.hasValue.value);
const fieldError = computed(() => props.error || validationMessage.value);
const invalid = computed(() => Boolean(fieldError.value));
watch(missingSelection, (missing) => {
  if (!missing) validationMessage.value = '';
});

// A custom virtualizer already decides which rows to mount and measure.
const externalWindow = ref(false);
const setScrollToIndex: SelectListSlot['setScrollToIndex'] = (callback) => {
  externalWindow.value = !!callback;
  select.list.value.setScrollToIndex(callback);
};

const pendingRows = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;

provide(selectItemContextKey, {
  externalWindow,
  activeIndex: select.activeIndex,
  reveal: {
    mounted(row, { value }) {
      observer ??= new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) pendingRows.get(entry.target)?.();
          }
        },
        { root: containerRef.value?.scrollElement, rootMargin: '384px 0px' },
      );
      pendingRows.set(row, value);
      observer.observe(row);
    },
    beforeUnmount(row) {
      observer?.unobserve(row);
      pendingRows.delete(row);
    },
  },
  showSelectedIcon,
  useOptionProps: select.useOptionProps,
  isOptionSelected: select.isOptionSelected,
});

const textFieldPlaceholder = computed(() => {
  if (props.filterable && open.value) {
    return filterPlaceholder.value;
  }

  return props.placeholder;
});

function handleMenuClosed() {
  renderList.value = false;
  closingFilter.value = undefined;
  select.handleMenuClosed();
}

const textFieldValue = computed(() => {
  if (props.filterable && open.value && (props.multiple || hasEditedFilter.value || filterQuery.value)) {
    return filterQuery.value;
  }
  return select.displayText.value;
});

function handleFieldInput(event: Event) {
  if (!props.filterable) return;
  // A native edit can replace the selected label with identical text and still start a search.
  if (!(event as InputEvent).isComposing) {
    closingFilter.value = undefined;
    hasEditedFilter.value = true;
    query.value = (event.target as HTMLInputElement).value;
  }
  select.handleFieldInput();
}

const filterAriaLabel = computed(() => {
  return messages.value.select.filterOptions(props.label);
});

const controlAttrs = computed(() => {
  const forwarded = { ...attrs };
  delete forwarded.class;
  delete forwarded.style;
  return forwarded;
});

function handleNativeSelectFocus(event: FocusEvent) {
  const nativeSelect = event.currentTarget as HTMLSelectElement;
  validationMessage.value = nativeSelect.validationMessage;
  // Focus the visible control after its error description has been rendered.
  void nextTick(() => {
    if (nativeSelect.matches(':focus')) select.focus();
  });
}

function handleFocus(event: FocusEvent) {
  emit('focus', event);
}

function handleBlur(event: FocusEvent) {
  const nextFocused = event.relatedTarget as Node | null;

  if (nextFocused && menuRef.value?.menuRef?.contains(nextFocused)) {
    return;
  }

  emit('blur', event);
}

function handleTriggerPointerDown(event: PointerEvent) {
  if (isDisabled() || (event.target as Element).closest('[data-part="clear-button"]')) return;
  if (props.filterable) {
    // Release a previous selection before the browser starts its new pointer selection.
    const input = textFieldRef.value?.el;
    if (
      !open.value &&
      !props.multiple &&
      event.button === 0 &&
      input &&
      event.target === input &&
      input.selectionStart !== input.selectionEnd
    ) {
      input.selectionStart = input.selectionEnd;
    }
    return;
  }

  const menu = menuRef.value?.menuRef;
  if (!menu) return;

  const trigger = event.currentTarget;
  if (!isHTMLElement(trigger)) return;
  cleanupPressDrag?.();
  reopenAfterHeldClick = false;
  cleanupPressDrag = startMenuPressDrag(event, {
    trigger,
    menu,
    open: select.openMenu,
    close: select.closeMenu,
    onFinish: ({ heldTriggerPress }) => {
      cleanupPressDrag = undefined;
      reopenAfterHeldClick = heldTriggerPress;
    },
  });
}

function handleFieldClick() {
  if (reopenAfterHeldClick) {
    reopenAfterHeldClick = false;
    select.openMenu();
    return;
  }

  if (open.value || isDisabled()) return;
  select.openMenu();
  if (props.filterable && !props.multiple && select.hasValue.value) {
    void nextTick(() => textFieldRef.value?.select());
  }
}

watch(
  () => textFieldRef.value?.containerEl,
  (nextContainer, previousContainer) => {
    if (nextContainer !== previousContainer) {
      releaseAnchorName?.();
      releaseAnchorName = nextContainer ? acquireAnchorName(nextContainer, anchorName) : undefined;
    }

    triggerRef.value = nextContainer ?? undefined;
  },
  {
    immediate: true,
    flush: 'post',
  },
);

onBeforeUnmount(() => {
  observer?.disconnect();
  releaseAnchorName?.();
  cleanupPressDrag?.();
});

defineExpose({
  el: textFieldRef,
  focus: select.focus,
  blur: select.blur,
  show: select.show,
  hide: select.hide,
  toggle: select.toggle,
});
provideShape(() => props.shape);
</script>

<template>
  <div
    class="m3-select"
    data-scope="select"
    data-part="root"
    :data-invalid="invalid ? 'true' : 'false'"
    :data-disabled="props.disabled ? 'true' : 'false'"
    :data-populated="select.hasValue.value ? 'true' : 'false'"
    :data-size="effectiveSize"
    :data-label-behavior="labelBehavior"
    :data-open="open ? 'true' : 'false'"
    :data-filterable="props.filterable ? 'true' : 'false'"
    :data-has-placeholder="props.placeholder ? 'true' : 'false'"
    :data-has-leading="hasLeading ? 'true' : 'false'"
    :style="labelClearanceStyle"
  >
    <div
      class="m3-select-trigger"
      data-part="trigger"
      @pointerdown="handleTriggerPointerDown"
      @click="handleFieldClick"
    >
      <TextField
        :id="triggerId"
        ref="textFieldRef"
        :shape="props.shape"
        :model-value="textFieldValue"
        class="m3-select-field"
        :label="props.label"
        :label-behavior="labelBehavior"
        :label-tooltip="open ? false : props.labelTooltip"
        :supporting-text="props.supportingText"
        :error="fieldError"
        :disabled="props.disabled"
        :visually-focused="open"
        :readonly="!props.filterable"
        :placeholder="textFieldPlaceholder"
        :size="effectiveSize"
        label-clearance="0rem"
        role="combobox"
        :aria-activedescendant="select.activeDescendant.value"
        :aria-autocomplete="props.filterable ? 'list' : 'none'"
        :aria-controls="menuId"
        :aria-expanded="open ? 'true' : 'false'"
        aria-haspopup="listbox"
        :aria-invalid="invalid ? 'true' : undefined"
        :aria-required="props.required ? 'true' : undefined"
        v-bind="controlAttrs"
        @input="handleFieldInput"
        @focus="handleFocus"
        @blur="handleBlur"
        @keydown="select.handleFilterKeydown"
      >
        <template v-if="slots.leading" #leading>
          <slot name="leading" />
        </template>
        <template v-if="slots.prefix" #prefix>
          <slot name="prefix" />
        </template>
        <template v-if="slots.suffix" #suffix>
          <slot name="suffix" />
        </template>
        <template #trailing>
          <slot v-if="slots.trailing" name="trailing" />
          <button
            v-state-layer
            v-if="props.clearable && select.hasValue.value && !props.disabled"
            v-focus-ring
            class="m3-select-clear-button m3-state-layer"
            data-part="clear-button"
            type="button"
            :aria-label="clearLabel"
            @mousedown.stop.prevent
            @click.stop="select.clearValue"
          >
            <Icon class="m3-select-clear-icon" name="close" data-part="clear-icon" />
          </button>
          <span class="m3-select-indicator" data-part="indicator" aria-hidden="true">
            <Icon name="arrow_drop_down" />
          </span>
        </template>
      </TextField>
    </div>

    <select
      v-if="props.required || props.name"
      class="m3-select-native"
      :name="props.name"
      :form="typeof controlAttrs.form === 'string' ? controlAttrs.form : undefined"
      :multiple="props.multiple"
      :required="props.required"
      :disabled="props.disabled"
      tabindex="-1"
      aria-hidden="true"
      @focus="handleNativeSelectFocus"
    >
      <!-- A separate placeholder keeps an authored empty-string option valid. -->
      <option v-if="!props.multiple" value="" disabled />
      <option
        v-for="(submittedValue, index) in select.submittedValues.value"
        :key="index"
        :value="submittedValue"
        :selected.attr="true"
      />
    </select>

    <Menu
      :id="menuId"
      ref="menuRef"
      v-model:open="open"
      class="m3-select-menu"
      data-part="menu"
      :color="props.menuColor"
      :style="{ 'position-anchor': anchorName }"
      role="listbox"
      :aria-label="props.label ?? attrs['aria-label'] ?? filterAriaLabel"
      :aria-multiselectable="props.multiple || undefined"
      @keydown="!isDisabled() && select.handleFilterKeydown($event)"
      @closed="handleMenuClosed"
    >
      <MenuContainer ref="containerRef" scrollable>
        <slot v-if="renderList" name="list" v-bind="select.list.value" :setScrollToIndex="setScrollToIndex">
          <!-- Local edits still update the transition group when the results are equivalent. -->
          <TransitionGroup
            v-memo="[
              select.filteredOptionEntries.value,
              props.filterable && props.filterMode !== 'external' ? filterQuery : undefined,
              select.selectedOptions.value,
              props.filterable,
              filterNoResultsText,
              slots.optionLeading,
              slots.optionTrailing,
            ]"
            tag="div"
            name="m3-select-options"
            class="m3-select-options"
            data-part="options"
          >
            <SelectItem
              v-for="({ option }, index) in select.filteredOptionEntries.value"
              :key="option.value"
              :index="index"
              :option="option"
            >
              <template v-if="slots.optionLeading" #leading="slotProps">
                <slot name="optionLeading" v-bind="slotProps" />
              </template>
              <template v-if="slots.optionTrailing" #trailing="slotProps">
                <slot name="optionTrailing" v-bind="slotProps" />
              </template>
            </SelectItem>

            <div
              v-if="props.filterable && !select.hasFilteredOptions.value"
              key="no-results"
              class="m3-select-empty"
              data-part="empty"
              aria-live="polite"
            >
              {{ filterNoResultsText }}
            </div>
          </TransitionGroup>
        </slot>
      </MenuContainer>
    </Menu>
  </div>
</template>

<style src="./Select.css"></style>
