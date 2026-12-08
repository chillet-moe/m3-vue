import '@/styles/theme.css';
import '@/styles/themes/default.css';
import { Tooltip } from '@/components/Tooltip';
import vTooltip, { type Placement } from '@/directives/Tooltip/vTooltip';
import { createApp, defineComponent, h, ref, withDirectives } from 'vue';
import { useDelegatedTooltip } from '@/composables/useDelegatedTooltip';

const standard = defineComponent({
  setup() {
    const placement = ref<Placement>('top');
    return () =>
      h('div', { style: { margin: '160px', '--md-duration-fast': '250ms' } }, [
        h('input', {
          id: 'placement',
          onInput: (event: Event) => {
            placement.value = (event.target as HTMLInputElement).value as Placement;
          },
        }),
        withDirectives(h('button', { id: 'trigger' }, 'Target'), [
          [vTooltip, { target: '#tip', placement: placement.value }],
        ]),
        h(Tooltip, { id: 'tip' }, () => 'Show keyboard lighting settings'),
        h(Tooltip, { id: 'closed-tip' }, () => 'Unopened tooltip'),
      ]);
  },
});

const Delegated = defineComponent({
  setup() {
    const container = ref<HTMLElement>();
    const { tooltipSlots } = useDelegatedTooltip(
      container,
      'delegated-tip',
      (anchor) => anchor.dataset.tip ?? null,
      (target) => (target as Element | null)?.closest<HTMLElement>('[data-tip]') ?? null,
    );
    return () =>
      h('div', { ref: container, style: 'margin:160px;display:flex;gap:80px' }, [
        h('button', { id: 'first', 'data-tip': 'First' }, 'First'),
        h('button', { id: 'second', 'data-tip': 'Second' }, 'Second'),
        ...tooltipSlots.map((slot) => h(Tooltip, { id: slot.id, key: slot.id }, () => slot.tooltip ?? '')),
      ]);
  },
});

createApp(
  new URLSearchParams(location.search).has('delegated')
    ? {
        setup() {
          const mounted = ref(true);
          return () => [
            h(
              'button',
              {
                onClick: () => {
                  mounted.value = false;
                },
              },
              'Unmount tooltips',
            ),
            mounted.value ? h(Delegated) : null,
          ];
        },
      }
    : standard,
).mount('#app');
