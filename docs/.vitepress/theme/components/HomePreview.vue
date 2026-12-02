<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { Button, Card, CheckBox, Chip, ChipGroup, CircularProgressIndicator, Slider, Switch } from '@/index';
import DocsCustomizeButton from '../../components/DocsCustomizeButton.vue';
import DocsThemeColor from '../../components/DocsThemeColor.vue';
import { useLocaleNavigation } from '../composables/nav';

import { docsStyles } from '../../customization/catalog';
import { useDocsCustomization } from '../../customization/state';
import { en } from '../../customization/en';
import { zh } from '../../customization/zh';

const { isChinese } = useLocaleNavigation();
const copy = computed(() => (isChinese.value ? zh : en));
const { resolvedDefaults, setDefault } = useDocsCustomization();
const styleName = useId();
const selectedStyle = computed(() =>
  docsStyles.find(
    ({ shape, appearance }) =>
      shape === resolvedDefaults.value.shape && appearance === resolvedDefaults.value.appearance,
  ),
);
function selectStyle(value: unknown) {
  const style = docsStyles.find(({ shape }) => shape === value);
  if (!style) return;
  setDefault('shape', style.shape);
  setDefault('appearance', style.appearance);
}

const enabled = ref(true);
const checked = ref(false);
const level = ref(60);
</script>

<template>
  <Card color="outlined" class="home-preview">
    <section class="samples" aria-labelledby="home-preview-title">
      <header class="preview-heading">
        <h2 id="home-preview-title" class="m3-typo-title-large">{{ isChinese ? '组件预览' : 'Component preview' }}</h2>
        <DocsThemeColor />
      </header>
      <div class="sample">
        <span class="sample-name m3-typo-label-large">Button</span>
        <Button variant="outlined" leading-icon="favorite" toggleable>
          <input type="checkbox" :aria-label="isChinese ? '收藏' : 'Save'" />
          {{ isChinese ? '收藏' : 'Save' }}
        </Button>
      </div>
      <div class="sample">
        <span class="sample-name m3-typo-label-large">Switch</span>
        <Switch v-model:checked="enabled" aria-label="Switch" />
      </div>
      <div class="sample">
        <span class="sample-name m3-typo-label-large">CheckBox</span>
        <CheckBox v-model:checked="checked" aria-label="CheckBox" />
      </div>
      <div class="sample slider-sample">
        <span class="sample-name m3-typo-label-large">Slider</span>
        <Slider v-model:value="level" :min="0" :max="100" :step="1" aria-label="Slider" />
      </div>
      <div class="sample">
        <span class="sample-name m3-typo-label-large">Progress</span>
        <div class="progress-preview">
          <CircularProgressIndicator :value="level" :max="100" size="3rem" aria-label="Progress" />
          <span class="sample-value m3-typo-label-medium" aria-hidden="true">{{ level }}</span>
        </div>
      </div>
    </section>
    <ChipGroup
      class="preview-settings"
      :name="styleName"
      :aria-label="copy.componentStyle"
      :model-value="selectedStyle?.shape"
      @update:model-value="selectStyle"
    >
      <div v-for="(style, index) in docsStyles" :key="style.shape" class="style-option">
        <Chip :value="style.shape">{{ copy[style.shape] }} · {{ copy[style.appearance] }}</Chip>
        <DocsCustomizeButton v-if="index === docsStyles.length - 1" icon="expand_more" />
      </div>
    </ChipGroup>
  </Card>
</template>

<style scoped>
.home-preview {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-inline-size: 0;
}
.samples {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 1.25rem 0.5rem;
  padding: clamp(1rem, 3vw, 2rem);
}
.preview-heading {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.preview-heading h2 {
  margin: 0;
}
.sample {
  display: grid;
  align-content: start;
  justify-items: start;
  gap: 0.5rem;
  min-inline-size: 0;
}
.sample-name,
.sample-value {
  color: var(--md-sys-color-on-surface-variant);
}
.slider-sample {
  grid-column: span 2;
  justify-self: stretch;
  justify-items: stretch;
}
.progress-preview {
  display: grid;
  place-items: center;
}
.progress-preview > * {
  grid-area: 1 / 1;
}
.sample-value {
  font-variant-numeric: tabular-nums;
}
.preview-settings {
  align-items: center;
  padding: 0.75rem clamp(1rem, 3vw, 2rem) 1rem;
  border-block-start: 1px solid var(--md-sys-color-outline-variant);
}
.style-option {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}
</style>
