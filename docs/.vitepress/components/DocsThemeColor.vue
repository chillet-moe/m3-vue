<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useId, useTemplateRef } from 'vue';
import { useData } from 'vitepress';
import { Button, ColorPicker, Popover, provideM3Locale, type ColorPickerValue } from '@/index';
import { formatHex, parseHex } from '@/components/ColorPicker/color';
import { zhHans } from '@/locales/zh-Hans';
import { defaultSourceColor } from '../customization/colors';
import { useDocsCustomization } from '../customization/state';
import { en } from '../customization/en';
import { zh } from '../customization/zh';

const { lang } = useData();
const label = computed(() => (lang.value === 'zh-Hans' ? zh : en).themeColor);
provideM3Locale({ locale: () => (lang.value === 'zh-Hans' ? zhHans : 'en') });
const { state, setSourceColor } = useDocsCustomization();
const current = computed(() => state.theme.sourceColor ?? defaultSourceColor);
const open = ref(false);
const color = computed<ColorPickerValue>({
  get: () => ({ ...parseHex(current.value)!, a: 1 }),
  set: (value) => setSourceColor(formatHex(value, false)),
});

const id = useId();
const trigger = shallowRef<HTMLButtonElement>();
const picker = useTemplateRef('picker');

async function toggle(event: MouseEvent) {
  trigger.value = event.currentTarget as HTMLButtonElement;
  open.value = !open.value;
  if (open.value) {
    await nextTick();
    picker.value?.focus();
  }
}
</script>

<template>
  <Button size="small" aria-haspopup="dialog" :aria-expanded="open" :aria-controls="id" @click="toggle">
    <template #leading><span class="color-swatch" :style="{ backgroundColor: current }" aria-hidden="true" /></template>
    {{ label }}
  </Button>
  <Popover
    :id="id"
    v-model:open="open"
    :anchor-element="trigger"
    placement="bottom-end"
    role="dialog"
    :aria-label="label"
    class="theme-color-popover"
  >
    <ColorPicker v-if="trigger" ref="picker" v-model:value="color" :alpha="false" />
  </Popover>
</template>

<style scoped>
.color-swatch {
  inline-size: 1rem;
  block-size: 1rem;
  border-radius: 50%;
  border: 1px solid var(--md-sys-color-outline-variant);
}
.theme-color-popover {
  --md-popover-padding: 0.25rem;
  inline-size: 20.625rem;
  position-try-fallbacks:
    flip-block,
    flip-inline,
    flip-block flip-inline,
    --docs-color-in-viewport;
}
@position-try --docs-color-in-viewport {
  position-area: none;
  inset: 0;
  margin: auto;
  block-size: max-content;
}
</style>
