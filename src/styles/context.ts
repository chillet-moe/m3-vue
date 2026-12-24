import { provideDefaultsGroup } from '../internal/defaultsGroup';
import { chipSizeContextKey } from '@/components/Chip/ChipContext';
import { switchSizeContextKey } from '@/components/Switch/SwitchContext';
import { provideRowSize, rowSizeContextKey } from './rowSize';
import { appearanceContextKey } from './appearance';
import { provide, type App, type MaybeRefOrGetter } from 'vue';
import type { M3ComponentDefaultsOptions } from '@/defaults';
import { listItemContextKey } from '@/components/ListItem/ListItemContext';
import { sliderContextKey } from '@/components/Slider/SliderContext';
import { menuDefaultsContextKey } from '@/components/Menu/MenuDefaultsContext';
import { buttonContextKey } from '@/components/Button/ButtonContext';
import { iconButtonContextKey } from '@/components/IconButton/IconButtonContext';
import type { FieldContext } from '@/components/TextField/FieldContext';
import { fieldContextKey } from '@/components/TextField/FieldContext';
import { provideShape, shapeContextKey, type M3Shape } from './shape';

export type M3ShapeOptions = {
  /** Default shape for shape-aware components. */
  shape?: MaybeRefOrGetter<M3Shape | undefined>;
};

export type M3FieldOptions = {
  /** Default size for single-line field controls. Accepts a reactive ref. */
  fieldSize?: FieldContext['size'];
  /** Default label presentation for TextField, Select and Combobox. */
  fieldLabelBehavior?: FieldContext['labelBehavior'];
  /** Show tooltips for external field labels. Defaults to false. */
  fieldLabelTooltip?: FieldContext['labelTooltip'];
};

/** Installs appearance defaults, providing each context once so shape and size coexist. */
export function installM3StyleDefaults(
  app: App | undefined,
  options: M3ShapeOptions & M3FieldOptions & M3ComponentDefaultsOptions = {},
): void {
  const set = app ? app.provide.bind(app) : provide;
  if (options.chipSize !== undefined) set(chipSizeContextKey, options.chipSize);
  if (options.switchSize !== undefined) set(switchSizeContextKey, options.switchSize);

  if (options.rowSize !== undefined) {
    if (app) app.provide(rowSizeContextKey, options.rowSize);
    else provideRowSize(options.rowSize);
  }

  if (options.appearance !== undefined)
    provideDefaultsGroup(app, appearanceContextKey, { appearance: options.appearance });

  if (options.shape !== undefined) {
    if (app) app.provide(shapeContextKey, options.shape);
    else provideShape(options.shape);
  }

  const { fieldSize, fieldLabelBehavior, fieldLabelTooltip } = options;
  if (fieldSize !== undefined || fieldLabelBehavior !== undefined || fieldLabelTooltip !== undefined) {
    provideDefaultsGroup(app, fieldContextKey, {
      size: fieldSize,
      labelBehavior: fieldLabelBehavior,
      labelTooltip: fieldLabelTooltip,
    });
  }

  provideDefaultsGroup(app, buttonContextKey, options.buttonDefaults);
  if (options.iconButtonSize !== undefined) {
    provideDefaultsGroup(app, iconButtonContextKey, { size: options.iconButtonSize });
  }
  provideDefaultsGroup(app, sliderContextKey, options.sliderDefaults);
  provideDefaultsGroup(app, listItemContextKey, options.listItemDefaults);
  if (options.menuColor !== undefined) provideDefaultsGroup(app, menuDefaultsContextKey, { color: options.menuColor });
}
