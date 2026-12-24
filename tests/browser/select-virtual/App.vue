<script setup lang="ts">
import { ref } from 'vue';
import { provideM3Defaults } from '@/defaults';
import { Select, type SelectModelValue } from '@/components/Select';
import { Combobox } from '@/components/Combobox';
import SelectVirtual from '../../../docs/demos/select/SelectVirtual.vue';
import { coffeeOptions } from '../../../docs/demos/shared/selectOptions';
const selected = ref<SelectModelValue>(['espresso']);
const closed = ref(0);
const longOptions = Array.from({ length: 200 }, (_, index) => ({
  label: `Option ${index}`,
  value: index,
  supportingText: index % 5 === 0 ? 'Additional information' : undefined,
}));
const showSelectedIcon = ref(true);
provideM3Defaults({ selectDefaults: { showSelectedIcon } });
</script>
<template>
  <main>
    <Select v-model="selected" label="Coffee" :options="coffeeOptions" multiple @closed="closed++" />
    <Combobox label="Find coffee" :options="coffeeOptions" />
    <SelectVirtual />
    <Select label="Long list" :options="longOptions" />
    <Select
      class="unit-select"
      model-value="mil"
      label="Coordinate unit"
      :options="['mm', 'mil', 'inch'].map((value) => ({ value, label: value }))"
      label-tooltip
    />
    <label><input id="show-checks" v-model="showSelectedIcon" type="checkbox" />Show selection marks</label>
    <Combobox label="Windowed" virtual :options="longOptions.slice(0, 30)">
      <template #optionLeading="{ option }"><span data-marker>{{ option.value }}</span></template>
      <template #optionTrailing="{ option }"><span data-suffix>{{ option.label }}</span></template>
    </Combobox>
    <Select label="Full list" :virtual="false" :options="longOptions" />
    <output id="closed">{{ closed }}</output>
  </main>
</template>
<style scoped>
main {
  display: grid;
  gap: 1rem;
  width: 24rem;
  padding: 2rem;
}
.unit-select {
  width: 68px;
  --md-density: -2;
}
</style>
