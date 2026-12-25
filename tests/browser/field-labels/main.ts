import '@/styles/themes/compact.css';
import { createApp, defineComponent, h, inject, provide, ref, type Component } from 'vue';
import { TextField, Select, Combobox, Button, fieldContextKey, M3VuePlugin, type FieldLabelBehavior } from '@/index';

const Toolbar = defineComponent({
  setup() {
    const labelTooltip = ref(false);
    provide(fieldContextKey, { ...inject(fieldContextKey, {}), labelTooltip });
    return () => [
      h(Button, { onClick: () => (labelTooltip.value = !labelTooltip.value) }, () => 'Toggle toolbar tooltips'),
      h(TextField, { modelValue: 'mm', label: ' ', 'aria-label': 'Toolbar unit' }),
      h(TextField, { as: 'textarea', modelValue: 'mm', label: 'Local unit', labelTooltip: true }),
    ];
  },
});

const app = createApp({
  setup() {
    const behavior = ref<FieldLabelBehavior>('external');
    provide(fieldContextKey, { ...inject(fieldContextKey, {}), labelBehavior: behavior, labelClearance: '24px' });
    const options = [
      { value: 'mm', label: 'mm' },
      { value: 'cm', label: 'cm' },
    ];
    return () =>
      h('main', [
        h(
          Button,
          { onClick: () => (behavior.value = behavior.value === 'external' ? 'floating' : 'external') },
          () => 'Toggle labels',
        ),
        ...([TextField, Select, Combobox] as Component[]).flatMap((Field, index) => [
          h('label', { for: `native-${index}` }, `Native ${index}`),
          h(Field, { id: `native-${index}`, modelValue: '', options }),
          h('span', { id: `custom-${index}` }, `Custom ${index}`),
          h(Field, {
            modelValue: '',
            label: 'Fallback',
            'aria-label': 'Explicit',
            'aria-labelledby': `custom-${index}`,
            options,
          }),
          h(Field, { modelValue: 'mm', label: `Hidden ${index}`, options }),
          h(Field, { modelValue: '', label: `Floating ${index}`, labelBehavior: 'floating', options }),
          h(Field, { modelValue: '', label: `Opt out ${index}`, labelTooltip: false, options }),
        ]),
        h(Toolbar),
      ]);
  },
});
if (new URLSearchParams(location.search).has('tooltips'))
  app.use(M3VuePlugin, { fieldDefaults: { labelTooltip: true } });
app.mount('#app');
