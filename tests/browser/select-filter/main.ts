import '@/styles/themes/default.css';
import { Combobox, Select } from '@/index';
import { createApp, h, ref } from 'vue';

const options = [
  { value: 'ny', label: 'New York' },
  { value: 'ca', label: 'California' },
];

createApp({
  setup() {
    const queries = ref<string[]>([]);
    const props = {
      options,
      'onUpdate:query': (query: string) => queries.value.push(query),
    };
    return () =>
      h('main', [
        h(Select, { ...props, label: 'State', filterable: true }),
        h(Combobox, { ...props, label: 'Search' }),
        h(Combobox, { options, label: 'Multiple', multiple: true, modelValue: ['ca'] }),
        h('output', JSON.stringify(queries.value)),
      ]);
  },
}).mount('#app');
