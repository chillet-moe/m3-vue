<script setup lang="ts">
import { computed, useId } from 'vue';
import { useData } from 'vitepress';
import { Chip, ChipGroup } from '@/index';
import { styleOptions } from '../customization/catalog';
import { useDocsCustomization } from '../customization/state';
import { en } from '../customization/en';
import { zh } from '../customization/zh';

const { setting } = defineProps<{ setting: keyof typeof styleOptions }>();
const { lang } = useData();
const copy = computed(() => (lang.value === 'zh-Hans' ? zh : en));
const name = useId();
const { state, setDefault } = useDocsCustomization();
</script>

<template>
  <div class="style-choices">
    <div class="style-heading m3-typo-label-large">{{ copy[setting] }}</div>
    <ChipGroup
      :name="name"
      :aria-label="copy[setting]"
      :model-value="state.defaults[setting] ?? ''"
      @update:model-value="setDefault(setting, String($event ?? ''))"
    >
      <Chip v-for="option in styleOptions[setting]" :key="option" :value="option">{{ copy[option] }}</Chip>
      <Chip value="">{{ copy.inherited }}</Chip>
    </ChipGroup>
  </div>
</template>

<style scoped>
.style-choices {
  display: grid;
  gap: 0.5rem;
  min-inline-size: 0;
}
.style-heading {
  color: var(--md-sys-color-on-surface-variant);
}
</style>
