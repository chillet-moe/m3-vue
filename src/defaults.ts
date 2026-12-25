import {
  computed,
  inject,
  provide,
  toValue,
  type App,
  type InjectionKey,
  type MaybeRef,
  type MaybeRefOrGetter,
} from 'vue';
import type { M3Preset } from './presets/types';
import { provideDefaultsGroup } from './internal/defaultsGroup';
import { shapeContextKey, type M3Shape } from './styles/shape';
import { rowSizeContextKey, type RowSize } from './styles/rowSize';
import { appearanceContextKey, type M3AppearanceContext } from './styles/appearance';
import { buttonContextKey, type ButtonDefaults } from './components/Button/ButtonContext';
import { iconButtonContextKey, type IconButtonDefaults } from './components/IconButton/IconButtonContext';
import { chipContextKey, type ChipContext } from './components/Chip/ChipContext';
import { cardContextKey, type CardContext } from './components/Card/CardContext';
import { fieldContextKey, type FieldContext } from './components/TextField/FieldContext';
import { switchSizeContextKey, type SwitchSize } from './components/Switch/SwitchContext';
import { listItemContextKey, type ListItemContext } from './components/ListItem/ListItemContext';
import { sliderContextKey, type SliderContext } from './components/Slider/SliderContext';
import { menuDefaultsContextKey, type MenuDefaultsContext } from './components/Menu/MenuDefaultsContext';
import { selectContextKey, type SelectContext } from './components/Select/SelectContext';
import { datePickerContextKey, type DatePickerContext } from './components/DatePicker/DatePickerContext';
import { timePickerContextKey, type TimePickerContext } from './components/TimePicker/TimePickerContext';

export type M3ComponentDefaultsOptions = {
  shape?: MaybeRefOrGetter<M3Shape | undefined>;
  rowSize?: MaybeRefOrGetter<RowSize | undefined>;
  appearance?: M3AppearanceContext['appearance'];
  buttonDefaults?: ButtonDefaults;
  iconButtonDefaults?: IconButtonDefaults;
  chipDefaults?: ChipContext;
  cardDefaults?: CardContext;
  fieldDefaults?: FieldContext;
  listItemDefaults?: ListItemContext;
  switchSize?: MaybeRef<SwitchSize | undefined>;
  sliderDefaults?: SliderContext;
  selectDefaults?: SelectContext;
  menuColor?: MenuDefaultsContext['color'];
  datePickerDefaults?: DatePickerContext;
  timePickerDefaults?: TimePickerContext;
};

export type M3DefaultsOptions = M3ComponentDefaultsOptions & { preset?: M3Preset };

export function installM3Defaults(app: App | undefined, options: M3DefaultsOptions): void {
  const preset = options.preset?.defaults;
  const set = app ? app.provide.bind(app) : provide;

  function provideValue<T>(
    key: InjectionKey<MaybeRefOrGetter<T | undefined>>,
    value: MaybeRefOrGetter<T | undefined>,
    fallback: MaybeRefOrGetter<T | undefined>,
  ) {
    if (value === undefined && fallback === undefined) return;

    const parent = app ? undefined : inject(key, undefined);
    set(
      key,
      computed(() => toValue(value) ?? toValue(fallback) ?? toValue(parent)),
    );
  }

  provideValue(shapeContextKey, options.shape, preset?.shape);
  provideValue(rowSizeContextKey, options.rowSize, preset?.rowSize);
  provideValue(switchSizeContextKey, options.switchSize, preset?.switchSize);

  if (options.appearance !== undefined || preset?.appearance !== undefined) {
    provideDefaultsGroup(
      app,
      appearanceContextKey,
      { appearance: options.appearance },
      { appearance: preset?.appearance },
    );
  }

  if (options.menuColor !== undefined || preset?.menuColor !== undefined) {
    provideDefaultsGroup(app, menuDefaultsContextKey, { color: options.menuColor }, { color: preset?.menuColor });
  }

  provideDefaultsGroup(app, buttonContextKey, options.buttonDefaults, preset?.buttonDefaults);
  provideDefaultsGroup(app, iconButtonContextKey, options.iconButtonDefaults, preset?.iconButtonDefaults);
  provideDefaultsGroup(app, chipContextKey, options.chipDefaults, preset?.chipDefaults);
  provideDefaultsGroup(app, cardContextKey, options.cardDefaults, preset?.cardDefaults);
  provideDefaultsGroup(app, fieldContextKey, options.fieldDefaults, preset?.fieldDefaults);
  provideDefaultsGroup(app, listItemContextKey, options.listItemDefaults, preset?.listItemDefaults);
  provideDefaultsGroup(app, sliderContextKey, options.sliderDefaults, preset?.sliderDefaults);
  provideDefaultsGroup(app, selectContextKey, options.selectDefaults, preset?.selectDefaults);
  provideDefaultsGroup(app, datePickerContextKey, options.datePickerDefaults, preset?.datePickerDefaults);
  provideDefaultsGroup(app, timePickerContextKey, options.timePickerDefaults, preset?.timePickerDefaults);
}

/** Override component defaults for descendants. Call once per setup. */
export function provideM3Defaults(options: M3DefaultsOptions): void {
  installM3Defaults(undefined, options);
}
