import type { M3Preset } from './presets/types';
import { installM3StyleDefaults } from './styles/context';
import { provideDefaultsGroup } from './internal/defaultsGroup';
import { selectContextKey, type SelectContext } from './components/Select/SelectContext';
import type { M3AppearanceContext } from './styles/appearance';
import type { TextFieldSize } from './components/TextField';
import type { SwitchSize } from './components/Switch/SwitchContext';
import type { RowSize } from './styles/rowSize';
import type { App, MaybeRef, MaybeRefOrGetter } from 'vue';
import type { ButtonDefaults } from './components/Button/ButtonContext';
import type { IconButtonContext } from './components/IconButton/IconButtonContext';
import type { ListItemContext } from './components/ListItem/ListItemContext';
import type { SliderContext } from './components/Slider/SliderContext';
import type { MenuDefaultsContext } from './components/Menu/MenuDefaultsContext';
import { datePickerContextKey, type DatePickerContext } from './components/DatePicker/DatePickerContext';
import { timePickerContextKey, type TimePickerContext } from './components/TimePicker/TimePickerContext';

export type M3ComponentDefaultsOptions = {
  /** Shared size for menu, tree and navigation rows. */
  rowSize?: MaybeRefOrGetter<RowSize | undefined>;
  /** Shared appearance; component-specific defaults and props take precedence. */
  appearance?: M3AppearanceContext['appearance'];
  buttonDefaults?: ButtonDefaults;
  listItemDefaults?: ListItemContext;
  chipSize?: MaybeRef<TextFieldSize>;
  switchSize?: MaybeRef<SwitchSize>;
  iconButtonSize?: IconButtonContext['size'];
  sliderDefaults?: SliderContext;
  selectDefaults?: SelectContext;
  menuColor?: MenuDefaultsContext['color'];
  datePickerDefaults?: DatePickerContext;
  timePickerDefaults?: TimePickerContext;
};

export type M3DefaultsOptions = M3Preset['defaults'] & { preset?: M3Preset };

/** Merge only defaults objects; refs remain intact and undefined inherits the preset. */
function resolveM3Preset(options: M3DefaultsOptions): M3DefaultsOptions {
  if (!options.preset) return options;

  const { preset, ...overrides } = options;
  const resolved = { ...preset.defaults } as M3DefaultsOptions;
  const groups = new Set([
    'buttonDefaults',
    'listItemDefaults',
    'sliderDefaults',
    'selectDefaults',
    'datePickerDefaults',
    'timePickerDefaults',
  ]);
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) continue;
    if (groups.has(key)) {
      const base = (resolved as Record<string, unknown>)[key] as object | undefined;
      (resolved as Record<string, unknown>)[key] = {
        ...base,
        ...Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined)),
      };
    } else {
      (resolved as Record<string, unknown>)[key] = value;
    }
  }
  return resolved;
}

export function installM3Defaults(app: App | undefined, options: M3DefaultsOptions): void {
  const defaults = resolveM3Preset(options);
  installM3StyleDefaults(app, defaults);
  provideDefaultsGroup(app, selectContextKey, defaults.selectDefaults);
  provideDefaultsGroup(app, datePickerContextKey, defaults.datePickerDefaults);
  provideDefaultsGroup(app, timePickerContextKey, defaults.timePickerDefaults);
}

/** Override component defaults for descendants. Call in setup. */
export function provideM3Defaults(options: M3DefaultsOptions): void {
  installM3Defaults(undefined, options);
}
