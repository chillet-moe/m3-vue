import '@/styles/themes/default.css';
import { createApp, h } from 'vue';
import { ColorField, Combobox, NumberField, Select, TextField } from '@/index';

const field = { disabled: true, name: 'field' };
const options = [{ value: 'id-1', label: 'Coffee' }];
createApp({
  render: () =>
    h('form', [
      h('button', { type: 'button' }, 'Start'),
      h(TextField, { ...field, label: 'Order', modelValue: 'ORD-42' }),
      h(TextField, { ...field, label: 'Notes', as: 'textarea', modelValue: 'First line\nSecond line' }),
      h(NumberField, { ...field, label: 'Amount', value: 12.5 }),
      h(ColorField, { ...field, label: 'Color', alpha: false, value: { r: 0, g: 1, b: 0, a: 1 } }),
      h(Select, { ...field, label: 'Drink', options, modelValue: 'id-1' }),
      h(Combobox, { ...field, label: 'Search', options, modelValue: 'id-1' }),
      h(TextField, { ...field, label: 'Date', type: 'date', modelValue: '2026-12-04' }),
      h('textarea', { 'aria-label': 'Paste here' }),
    ]),
}).mount('#app');
