import '@/styles/themes/default.css';
import { createApp, h, reactive } from 'vue';
import { TextField, SliderField, Select, Combobox, Button, IconButton, Chip, Icon } from '@/index';
const units = reactive<Record<string, string | undefined>>({ 'extra-small': 'mm', small: 'mm', medium: 'mm' });
createApp(() =>
  h(
    'main',
    (['extra-small', 'small', 'medium'] as const).map((size) =>
      h('section', { 'data-size': size }, [
        h(IconButton, { size, icon: 'search', variant: 'outlined', 'aria-label': 'Search' }),
        h(Chip, { size }, () => 'Unit'),
        h(Button, { size, variant: 'outlined', leadingIcon: 'search' }, () => 'Search'),
        h(
          TextField,
          { size, modelValue: 'Assembly', label: 'Name', labelBehavior: 'external' },
          { leading: () => h(Icon, { name: 'search' }) },
        ),
        h(SliderField, { size, value: 42, 'aria-label': 'Amount' }),
        h(Select, {
          size,
          modelValue: units[size],
          'onUpdate:modelValue': (value: unknown) => {
            units[size] = typeof value === 'string' ? value : undefined;
          },
          options: [{ value: 'mm', label: 'mm' }],
          label: 'Units',
          clearable: true,
        }),
        h(Combobox, { size, modelValue: 'mm', options: [{ value: 'mm', label: 'mm' }], label: 'Units' }),
      ]),
    ),
  ),
).mount('#app');
