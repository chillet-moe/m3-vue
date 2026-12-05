<script setup lang="ts">
import { ref } from 'vue';
import {
  Slider,
  SliderField,
  ColorPicker,
  Menu,
  MenuItem,
  MenuSubMenu,
  Select,
  Combobox,
  TimePicker,
  vDropdown,
  vContextMenu,
} from '@/index';

const example = location.search.slice(1);
const triggerRoles = ['menuitem', 'menuitemcheckbox', 'menuitemradio'] as const;
const amount = ref(50);
const color = ref({ r: 0.6, g: 0.2, b: 0.1, a: 1 });
const open = ref(example === 'time');
const drink = ref('coffee');
const options = [
  { label: 'Coffee', value: 'coffee' },
  { label: 'Tea', value: 'tea' },
];
</script>
<template>
  <fieldset id="host" disabled>
    <Slider v-if="example === 'slider'" v-model:value="amount" wheel value-indicator :min="0" :max="100" :step="1" />
    <SliderField v-if="example === 'slider-field'" v-model:value="amount" />
    <output id="amount">{{ amount }}</output>
    <ColorPicker v-if="example === 'color'" v-model:value="color" />
    <output id="color">{{ JSON.stringify(color) }}</output>
    <template v-if="example === 'menus'">
      <button id="dropdown" v-dropdown="'#popup'">Dropdown</button>
      <button id="context" v-context-menu="'#popup'">Context</button>
      <Menu id="popup"><MenuItem label="Item" /></Menu>
      <MenuSubMenu v-for="role in triggerRoles" :key="role">
        <template #trigger><MenuItem :role="role" :label="role" /></template>
        <MenuItem label="Child" />
      </MenuSubMenu>
    </template>
    <form id="selection-form" />
    <component
      v-if="example === 'select' || example === 'combobox'"
      :is="example === 'select' ? Select : Combobox"
      :options="options"
      label="Drink"
      name="drink"
      v-model="drink"
      form="selection-form"
    />
    <output id="drink">{{ drink }}</output>
    <TimePicker
      v-if="example === 'time'"
      v-model:open="open"
      model-value="08:00"
      format="24h"
      variant="docked"
      input-mode="clock"
    />
  </fieldset>
</template>
