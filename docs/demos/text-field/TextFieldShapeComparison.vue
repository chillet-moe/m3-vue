<script setup lang="ts">
import { ref } from 'vue';
import { CheckBox } from '@/components/CheckBox';
import { TextField } from '@/components/TextField';

const sizes = ['extra-small', 'small', 'medium'] as const;
const shapes = ['sharp', 'minimal', 'square', 'rounded'] as const;
const density = ref('0');
const leading = ref(false);
const trailing = ref(false);
</script>

<template>
  <div class="shape-comparison">
    <TextField v-model="density" label="--md-density" label-behavior="floating" type="number" size="small" />
    <div class="shape-comparison__slots">
      <CheckBox v-model:checked="leading"><code>#leading</code></CheckBox>
      <CheckBox v-model:checked="trailing"><code>#trailing</code></CheckBox>
    </div>
    <div v-for="size in sizes" :key="size" class="shape-comparison__row" :style="{ '--md-density': density || 0 }">
      <code>{{ size }}</code>
      <div class="shape-comparison__fields">
        <TextField
          v-for="shape in shapes"
          :key="shape"
          :label="shape"
          :size="size"
          :shape="shape"
          label-behavior="floating"
          model-value="1221"
          readonly
        >
          <template v-if="leading" #leading>
            <span class="m3-icon" aria-hidden="true">payments</span>
          </template>
          <template v-if="trailing" #trailing>
            <span class="m3-icon" aria-hidden="true">lock</span>
          </template>
        </TextField>
      </div>
    </div>
  </div>
</template>

<style scoped>
.shape-comparison {
  display: grid;
  gap: 1.5rem;
  inline-size: 100%;
}

.shape-comparison__slots {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}

.shape-comparison__row {
  display: grid;
  gap: 1rem;
}

.shape-comparison__fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10.5rem), 1fr));
  gap: 1.25rem 0.75rem;
}
</style>
