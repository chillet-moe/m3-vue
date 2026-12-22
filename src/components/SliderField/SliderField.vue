<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import type { TextFieldSize } from '@/components/TextField/TextField.vue';
import type { M3Shape } from '@/styles/shape';
import { useFieldShape, useFieldSize } from '@/components/TextField/FieldContext';
import { parseDecimal } from '@/internal/parseDecimal';
import { getSliderLimits, moveSliderSteps, snapSliderValue } from '@/internal/sliderSteps';

export type SliderFieldProps = {
  /** Lower end of the displayed range. */
  min?: number;
  /** Upper end of the displayed range. */
  max?: number;
  /** Lowest selectable value and origin of the step grid. Defaults to min. */
  lowerLimit?: number;
  /** Highest selectable value, even when it is between steps. Defaults to max. */
  upperLimit?: number;
  /** Update the model during a drag (input) or on release (change). */
  updateOn?: 'input' | 'change';
  /** Increment for dragging and arrow keys. */
  step?: number;
  /** Format the resting field. Text editing uses the full numeric value. */
  formatValue?: (value: number) => string;
  /** Discard an out-of-range text entry on commit instead of clamping it. */
  rejectOutOfRange?: boolean;
  /** Field size. Inherits the field default and falls back to extra-small. */
  size?: TextFieldSize;
  /** Corner style. Inherits the field or shared shape default. */
  shape?: M3Shape;
  disabled?: boolean;
};

const {
  min = 0,
  max = 100,
  lowerLimit,
  upperLimit,
  updateOn = 'input',
  step = 1,
  size,
  shape,
  disabled,
  formatValue,
  rejectOutOfRange,
} = defineProps<SliderFieldProps>();
const effectiveShape = useFieldShape(() => shape);
const effectiveSize = useFieldSize(() => size, 'extra-small');
const value = defineModel<number>('value', { required: true });
const input = useTemplateRef('input');
const draft = ref<string>();
const editing = computed(() => draft.value !== undefined);
const limits = computed(() => getSliderLimits(min, max, lowerLimit, upperLimit));

const dragThreshold = 4;
const gesture = ref<{
  id: number;
  startX: number;
  startY: number;
  startValue: number;
  width: number;
  preview?: number;
}>();
// Updating a focused text input’s value forces layout. Paint drag previews through its placeholder.
const dragging = computed(() => gesture.value?.preview !== undefined);
const currentValue = computed(() => (updateOn === 'change' ? (gesture.value?.preview ?? value.value) : value.value));
const displayValue = computed(() => draft.value ?? formatValue?.(currentValue.value) ?? String(currentValue.value));
const fill = computed(() => (max > min ? Math.max(0, Math.min(1, (currentValue.value - min) / (max - min))) : 0));
const isDisabled = () => disabled || input.value?.matches(':disabled') === true;

async function beginEdit() {
  if (isDisabled() || editing.value || gesture.value) return;
  draft.value = String(value.value);
  await nextTick();
  input.value?.focus();
  input.value?.select();
}

function onInput(event: Event) {
  if (editing.value) draft.value = (event.target as HTMLInputElement).value;
}

function commit() {
  if (draft.value === undefined) return;
  const number = parseDecimal(draft.value.trim());
  draft.value = undefined;
  if (isDisabled() || number === undefined) return;
  const { minimum, maximum } = limits.value;
  if (rejectOutOfRange && (number < minimum || number > maximum)) return;
  value.value = Math.min(maximum, Math.max(minimum, number));
}

function onKeydown(event: KeyboardEvent) {
  if (isDisabled() || event.isComposing || gesture.value) return;
  if (editing.value) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      draft.value = undefined;
    } else if (event.key === 'Enter') {
      commit();
    } else {
      return;
    }
    event.preventDefault();
    return;
  }

  const { minimum, maximum } = limits.value;
  switch (event.key) {
    case 'Enter':
      beginEdit();
      break;
    case 'ArrowUp':
    case 'ArrowRight':
      value.value = moveSliderSteps(value.value, 1, minimum, maximum, step);
      break;
    case 'ArrowDown':
    case 'ArrowLeft':
      value.value = moveSliderSteps(value.value, -1, minimum, maximum, step);
      break;
    case 'Home':
      value.value = minimum;
      break;
    case 'End':
      value.value = maximum;
      break;
    default:
      return;
  }
  event.preventDefault();
}

function onPointerDown(event: PointerEvent) {
  if (isDisabled() || editing.value || gesture.value || event.button !== 0 || !event.isPrimary) return;
  event.preventDefault();
  const field = event.currentTarget as HTMLInputElement;
  field.focus();
  field.setPointerCapture(event.pointerId);
  gesture.value = {
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startValue: value.value,
    width: field.getBoundingClientRect().width,
  };
}

function onPointerMove(event: PointerEvent) {
  const current = gesture.value;
  if (!current || event.pointerId !== current.id) return;
  if (isDisabled()) return;
  const deltaX = event.clientX - current.startX;
  if (current.preview === undefined) {
    const deltaY = event.clientY - current.startY;
    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < dragThreshold) return;
    current.preview = current.startValue;
  }
  if (current.width <= 0) return;
  const target = current.startValue + (deltaX / current.width) * (max - min);
  if (target === current.preview) return;
  const next = snapSliderValue(target, limits.value.minimum, limits.value.maximum, step);
  if (next === current.preview) return;

  current.preview = next;
  if (updateOn === 'input') value.value = next;
}

function onPointerUp(event: PointerEvent) {
  if (gesture.value?.id !== event.pointerId) return;
  onPointerMove(event);
  const { preview } = gesture.value;
  gesture.value = undefined;
  if (preview === undefined) beginEdit();
  else if (updateOn === 'change' && !isDisabled()) value.value = preview;
}

function cancelPointer(event: PointerEvent) {
  if (gesture.value?.id === event.pointerId) gesture.value = undefined;
}

// Parent updates supersede an in-progress draft; disabling also ends the pointer gesture.
watch([value, () => disabled], () => {
  draft.value = undefined;
  if (disabled) gesture.value = undefined;
});
</script>

<template>
  <input
    ref="input"
    class="m3-slider-field m3-field-size"
    data-scope="slider-field"
    data-part="root"
    data-m3-shape
    :data-shape="effectiveShape"
    :data-size="effectiveSize"
    type="text"
    inputmode="decimal"
    :role="editing ? undefined : 'spinbutton'"
    :aria-valuenow="editing ? undefined : currentValue"
    :aria-valuemin="editing ? undefined : limits.minimum"
    :aria-valuemax="editing ? undefined : limits.maximum"
    :readonly="!editing"
    :disabled="disabled"
    :aria-valuetext="dragging ? displayValue : undefined"
    :placeholder="dragging ? displayValue : undefined"
    :value="dragging ? '' : displayValue"
    :style="{ '--_fill': fill * 100 + '%' }"
    @input="onInput"
    @blur="
      gesture = undefined;
      commit();
    "
    @keydown="onKeydown"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="cancelPointer"
    @lostpointercapture="cancelPointer"
    @click="$event.detail === 0 && beginEdit()"
  />
</template>

<style src="./SliderField.css"></style>
