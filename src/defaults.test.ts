// @vitest-environment jsdom
import { presets } from './presets/definitions';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, defineComponent, h, nextTick, provide, ref } from 'vue';
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Chip,
  ListItem,
  IconButton,
  Slider,
  Menu,
  Select,
  TextField,
  DatePicker,
  TimePicker,
  M3VuePlugin,
  provideM3Defaults,
  buttonContextKey,
  iconButtonContextKey,
  sliderContextKey,
  menuDefaultsContextKey,
  datePickerContextKey,
  timePickerContextKey,
  type M3ComponentDefaultsOptions,
} from '@/index';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('component defaults', () => {
  it.each(['plugin', 'provide'] as const)(
    'resolves reactive %s preferences with subtree and prop overrides',
    async (mode) => {
      const size = ref<'small' | 'large'>('small');
      const appearance = ref<'standard' | 'expressive'>('expressive');
      const color = ref<'standard' | 'vibrant'>('vibrant');
      const format = ref<'12h' | '24h'>('12h');
      const inputMode = ref<'clock' | 'keyboard'>('keyboard');
      const firstDayOfWeek = ref<0 | 1>(1);
      const controls = (id: string, explicit = false) =>
        h('section', { id }, [
          h(Button, { size: explicit ? 'medium' : undefined }, () => 'Action'),
          h(IconButton, { icon: 'settings', size: explicit ? 'medium' : undefined }),
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            value: 5,
            size: explicit ? 'medium' : undefined,
            appearance: explicit ? 'standard' : undefined,
          }),
          h(Menu, { color: explicit ? 'standard' : undefined }),
          h(Select, { options: [], menuColor: explicit ? 'standard' : undefined }),
          h(DatePicker, { locale: 'en-US', today: '2026-10-15', firstDayOfWeek: explicit ? 0 : undefined }),
          h(TimePicker, {
            locale: 'en-US',
            format: explicit ? '24h' : undefined,
            inputMode: explicit ? 'clock' : undefined,
          }),
          h(TextField, {
            modelValue: '',
            type: 'time',
            timePickerFormat: explicit ? '24h' : undefined,
            timePickerInputMode: explicit ? 'clock' : undefined,
          }),
        ]);
      const Subtree = defineComponent({
        setup() {
          provide(buttonContextKey, { size: 'medium' });
          provide(iconButtonContextKey, { size: 'medium' });
          provide(sliderContextKey, { size: 'medium' });
          provide(menuDefaultsContextKey, { color: 'standard' });
          provide(datePickerContextKey, { firstDayOfWeek: 0 });
          provide(timePickerContextKey, { format: '24h', inputMode: 'clock' });
          return () => controls('subtree');
        },
      });
      const app = createApp(() => h('main', [controls('app'), controls('explicit', true), h(Subtree)]));
      const options = {
        buttonDefaults: { size },
        iconButtonDefaults: { size },
        sliderDefaults: { size, appearance },
        menuColor: color,
        datePickerDefaults: { firstDayOfWeek },
        timePickerDefaults: { format, inputMode },
      } satisfies M3ComponentDefaultsOptions;
      if (mode === 'plugin') app.use(M3VuePlugin, { ...options, shape: 'square' });
      else {
        app.provide(buttonContextKey, { size });
        app.provide(iconButtonContextKey, { size });
        app.provide(sliderContextKey, { size, appearance });
        app.provide(menuDefaultsContextKey, { color });
        app.provide(datePickerContextKey, { firstDayOfWeek });
        app.provide(timePickerContextKey, { format, inputMode });
      }
      const container = document.createElement('div');
      document.body.appendChild(container);
      app.mount(container);
      const assertControls = (
        id: string,
        expectedSize: string,
        expectedColor: string,
        expectedFormat: string,
        expectedMode: string,
        expectedDay: string,
      ) => {
        const root = container.querySelector(`#${id}`)!;
        expect(root.querySelector<HTMLElement>('[data-scope="button"][data-part="root"]')?.dataset.size).toBe(
          expectedSize,
        );
        expect(root.querySelector<HTMLElement>('[data-scope="icon-button"][data-part="root"]')?.dataset.size).toBe(
          expectedSize,
        );
        expect(
          root
            .querySelector(`[data-scope="slider"][data-part="root"]`)
            ?.classList.contains(`m3-slider-${expectedSize}`),
        ).toBe(true);
        const menus = root.querySelectorAll<HTMLElement>(
          '[data-scope="menu"][data-part="root"], [data-scope="select"] [data-part="menu"]',
        );
        expect(menus.length).toBe(2);
        for (const menu of menus) expect(menu.dataset.color).toBe(expectedColor);
        const pickers = root.querySelectorAll<HTMLElement>('[data-scope="time-picker"][data-part="root"]');
        expect(pickers.length).toBe(2);
        for (const picker of pickers) {
          expect(picker.dataset.format).toBe(expectedFormat);
          expect(picker.dataset.inputMode).toBe(expectedMode);
        }
        expect(root.querySelector('[data-part="weekdays"]')?.firstElementChild?.textContent).toBe(expectedDay);
      };
      try {
        expect(container.querySelector('#app .m3-slider-expressive')).not.toBeNull();
        expect(container.querySelector('#explicit .m3-slider-standard')).not.toBeNull();
        expect(container.querySelector('#subtree .m3-slider-standard')).not.toBeNull();
        assertControls('app', 'small', 'vibrant', '12h', 'keyboard', 'M');
        assertControls('subtree', 'medium', 'standard', '24h', 'clock', 'S');
        assertControls('explicit', 'medium', 'standard', '24h', 'clock', 'S');
        if (mode === 'plugin')
          expect(container.querySelector<HTMLElement>('#app [data-scope="button"]')?.dataset.shape).toBe('square');
        size.value = 'large';
        appearance.value = 'standard';
        color.value = 'standard';
        format.value = '24h';
        inputMode.value = 'clock';
        firstDayOfWeek.value = 0;
        await nextTick();
        expect(container.querySelector('#app .m3-slider-standard')).not.toBeNull();
        assertControls('app', 'large', 'standard', '24h', 'clock', 'S');
        assertControls('subtree', 'medium', 'standard', '24h', 'clock', 'S');
        assertControls('explicit', 'medium', 'standard', '24h', 'clock', 'S');
      } finally {
        app.unmount();
      }
    },
  );
});

it('merges nested preferences per field, reacts to undefined, and preserves explicit false', async () => {
  const appWheel = ref(true);
  const localIndicator = ref<boolean | undefined>(false);
  const localAppearance = ref<'standard' | 'expressive' | undefined>(undefined);
  const localMorph = ref<boolean | undefined>(undefined);
  const controls = (id: string, explicit = false) =>
    h('section', { id }, [
      h(Slider, {
        min: 0,
        max: 10,
        step: 1,
        value: 5,
        wheel: explicit ? false : undefined,
        valueIndicator: explicit ? true : undefined,
        appearance: explicit ? 'standard' : undefined,
      }),
      h(ListItem, { title: 'Item', appearance: explicit ? 'standard' : undefined }),
      h(Button, { pressShapeMorph: explicit ? true : undefined }, () => 'Action'),
      h(ButtonGroup, {}, () => h(Button, {}, () => 'Grouped')),
    ]);
  const Inner = defineComponent({
    setup() {
      provideM3Defaults({
        sliderDefaults: { size: 'small' },
        buttonDefaults: { size: 'small' },
        listItemDefaults: { appearance: undefined },
      });
      return () => h('div', [controls('inner'), controls('explicit', true)]);
    },
  });
  const Outer = defineComponent({
    setup() {
      provideM3Defaults({
        sliderDefaults: { valueIndicator: localIndicator },
        buttonDefaults: { pressShapeMorph: localMorph },
        listItemDefaults: { appearance: localAppearance },
      });
      return () => h(Inner);
    },
  });
  const app = createApp(() => h('div', [controls('app'), h(Outer)]));
  app.use(M3VuePlugin, {
    shape: 'square',
    sliderDefaults: { appearance: 'expressive', size: 'large', wheel: appWheel, valueIndicator: true },
    buttonDefaults: { size: 'large', pressShapeMorph: false },
    listItemDefaults: { appearance: 'expressive' },
  });
  const container = document.createElement('div');
  document.body.appendChild(container);
  app.mount(container);
  await nextTick();
  const input = (id: string) => container.querySelector<HTMLInputElement>(`#${id} input[type="range"]`)!;
  const wheel = (id: string) => {
    const event = new WheelEvent('wheel', { deltaY: -1, cancelable: true });
    input(id).dispatchEvent(event);
    return event.defaultPrevented;
  };
  const root = (id: string, scope: string) =>
    container.querySelector<HTMLElement>(`#${id} [data-scope="${scope}"][data-part="root"]`)!;
  try {
    expect(root('inner', 'slider').classList.contains('m3-slider-expressive')).toBe(true);
    expect(root('inner', 'slider').classList.contains('m3-slider-small')).toBe(true);
    expect(root('app', 'slider').classList.contains('m3-slider-large')).toBe(true);
    expect(root('inner', 'item').dataset.appearance).toBe('expressive');
    expect(root('inner', 'button').dataset.shape).toBe('square');
    expect(root('inner', 'button').dataset.size).toBe('small');
    expect(root('inner', 'button').dataset.pressShapeMorph).toBe('false');
    expect(
      container
        .querySelector('#inner [data-scope="button-group"] [data-scope="button"]')
        ?.getAttribute('data-press-shape-morph'),
    ).toBe('false');
    expect(input('app').hasAttribute('aria-controls')).toBe(true);
    expect(input('inner').hasAttribute('aria-controls')).toBe(false);
    expect(input('explicit').hasAttribute('aria-controls')).toBe(true);
    expect(wheel('inner')).toBe(true);
    expect(wheel('explicit')).toBe(false);
    expect(root('explicit', 'item').dataset.appearance).toBe('standard');
    expect(root('explicit', 'button').dataset.pressShapeMorph).toBe('true');
    localIndicator.value = undefined;
    localAppearance.value = 'standard';
    localMorph.value = true;
    appWheel.value = false;
    await nextTick();
    expect(input('inner').hasAttribute('aria-controls')).toBe(true);
    expect(root('inner', 'item').dataset.appearance).toBe('standard');
    expect(root('inner', 'button').dataset.pressShapeMorph).toBe('true');
    expect(wheel('inner')).toBe(false);
    localAppearance.value = undefined;
    localMorph.value = undefined;
    await nextTick();
    expect(root('inner', 'item').dataset.appearance).toBe('expressive');
    expect(root('inner', 'button').dataset.pressShapeMorph).toBe('false');
  } finally {
    app.unmount();
  }
});

it('scopes preset defaults and inherits individual fields through nested overrides', async () => {
  const behavior = ref<'floating' | undefined>('floating');
  const Inner = defineComponent({
    setup() {
      provideM3Defaults({ fieldDefaults: { labelBehavior: behavior } });
      return () => h(TextField, { modelValue: '' });
    },
  });
  const Outer = defineComponent({
    setup() {
      provideM3Defaults({
        preset: presets.compact,
        shape: 'sharp',
        buttonDefaults: { pressShapeMorph: false },
      });
      return () => h('section', [h(Inner), h(Button), h(Button, { size: 'medium' })]);
    },
  });
  const app = createApp(() => h('main', [h(Button), h(Outer)]));
  app.use(M3VuePlugin, { buttonDefaults: { size: 'large' } });
  const container = document.createElement('div');
  app.mount(container);

  try {
    const buttons = container.querySelectorAll<HTMLElement>('[data-scope="button"][data-part="root"]');
    expect(Array.from(buttons, (button) => button.dataset.size)).toEqual(['large', 'small', 'medium']);
    const field = container.querySelector<HTMLElement>('[data-scope="text-field"]')!;
    expect(field.dataset.size).toBe('small');
    expect(field.dataset.shape).toBe('sharp');
    expect(field.dataset.labelBehavior).toBe('floating');

    behavior.value = undefined;
    await nextTick();
    expect(field.dataset.labelBehavior).toBe('external');
  } finally {
    app.unmount();
  }
});

it('inherits Button preferences across variant overrides while groups own their variant', async () => {
  const size = ref<'medium' | undefined>('medium');
  const variant = ref<'text' | undefined>('text');
  const Inner = defineComponent({
    setup() {
      provideM3Defaults({ buttonDefaults: { variant } });
      const item = () => h(ButtonGroupItem, { value: 'a' }, () => 'A');
      return () =>
        h('section', [
          h(Button),
          h(ButtonGroup, { name: 'default' }, item),
          h(
            ButtonGroup,
            { name: 'explicit', variant: 'outlined', size: 'large', shape: 'square', pressShapeMorph: true },
            item,
          ),
        ]);
    },
  });
  const app = createApp({
    setup() {
      provideM3Defaults({ preset: presets.compact, shape: 'rounded', buttonDefaults: { size, variant: 'tonal' } });
      return () => h(Inner);
    },
  });
  app.use(M3VuePlugin, {
    shape: 'minimal',
    buttonDefaults: { size: 'extra-small', variant: 'outlined', pressShapeMorph: false },
  });
  const host = document.createElement('div');
  app.mount(host);
  try {
    const buttons = host.querySelectorAll<HTMLElement>('[data-scope="button"]');
    const group = host.querySelector<HTMLElement>('[data-scope="button-group"]')!;
    expect(buttons[0]!.dataset).toMatchObject({
      variant: 'text',
      size: 'medium',
      shape: 'rounded',
      pressShapeMorph: 'false',
    });
    expect(group.dataset.size).toBe('medium');
    expect(buttons[1]!.dataset).toMatchObject({
      variant: 'tonal',
      size: 'medium',
      shape: 'rounded',
      pressShapeMorph: 'false',
    });
    expect(buttons[2]!.dataset).toMatchObject({
      variant: 'outlined',
      size: 'large',
      shape: 'square',
      pressShapeMorph: 'true',
    });

    size.value = undefined;
    variant.value = undefined;
    await nextTick();
    expect(buttons[0]!.dataset).toMatchObject({ size: 'small', variant: 'tonal' });
    expect(group.dataset.size).toBe('small');
    expect(buttons[1]!.dataset.size).toBe('small');
  } finally {
    app.unmount();
  }
});

it('keeps component shapes independent and allows explicit chip overrides', () => {
  const app = createApp({
    setup() {
      provideM3Defaults({
        shape: 'minimal',
        iconButtonDefaults: { width: 'narrow' },
        chipDefaults: { selectedIcon: false },
      });
      return () =>
        h('div', [
          h(Button),
          h(ListItem),
          h(Card),
          h(IconButton, { icon: 'add' }),
          h(Chip, { modelValue: true }),
          h(Chip, { modelValue: true, selectedIcon: 'check', elevated: false }),
        ]);
    },
  });
  app.use(M3VuePlugin, {
    preset: presets.compact,
    buttonDefaults: { shape: 'rounded' },
    cardDefaults: { color: 'outlined' },
    iconButtonDefaults: { variant: 'tonal', shape: 'square' },
    chipDefaults: { shape: 'sharp', elevated: true },
  });
  const host = document.createElement('div');
  app.mount(host);
  try {
    const root = (scope: string) => host.querySelector<HTMLElement>(`[data-scope="${scope}"][data-part="root"]`)!;
    expect(root('button').dataset.shape).toBe('rounded');
    expect(root('item').dataset.shape).toBe('minimal');
    expect(root('card').dataset.color).toBe('outlined');
    expect(root('icon-button').dataset).toMatchObject({
      size: 'extra-small',
      width: 'narrow',
      variant: 'tonal',
      shape: 'square',
    });
    const chips = host.querySelectorAll<HTMLElement>('[data-scope="chip"]');
    expect(chips[0]!.dataset).toMatchObject({ shape: 'sharp', elevated: 'true', selected: 'true' });
    expect(chips[0]!.querySelector('[data-part="leading"]')).toBeNull();
    expect(chips[1]!.dataset).toMatchObject({ elevated: 'false', leadingSource: 'selected-icon' });
  } finally {
    app.unmount();
  }
});
