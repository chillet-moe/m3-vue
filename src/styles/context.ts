import { chipSizeContextKey } from '@/components/Chip/ChipContext';
import { switchSizeContextKey } from '@/components/Switch/SwitchContext';
import { rowSizeContextKey } from './rowSize';
import { appearanceContextKey } from './appearance';
import type { App, MaybeRef } from 'vue';
import type { M3ComponentDefaultsOptions } from '@/defaults';
import { listItemContextKey } from '@/components/ListItem/ListItemContext';
import { sliderContextKey } from '@/components/Slider/SliderContext';
import { menuDefaultsContextKey } from '@/components/Menu/MenuDefaultsContext';
import { buttonContextKey } from '@/components/Button/ButtonContext';
import { iconButtonContextKey } from '@/components/IconButton/IconButtonContext';
import type { FieldContext } from '@/components/TextField/FieldContext';
import { fieldContextKey } from '@/components/TextField/FieldContext';
import { shapeContextKey, type M3Shape } from './shape';

export type M3ShapeOptions = {
  /** Default shape for shape-aware components. */
  shape?: MaybeRef<M3Shape>;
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
  app: App,
  options: M3ShapeOptions & M3FieldOptions & M3ComponentDefaultsOptions = {},
): void {
  if (options.chipSize !== undefined) app.provide(chipSizeContextKey, options.chipSize);
  if (options.switchSize !== undefined) app.provide(switchSizeContextKey, options.switchSize);
  if (options.rowSize !== undefined) app.provide(rowSizeContextKey, options.rowSize);
  if (options.appearance !== undefined) app.provide(appearanceContextKey, { appearance: options.appearance });
  if (options.shape !== undefined) app.provide(shapeContextKey, options.shape);
  const { fieldSize, fieldLabelBehavior, fieldLabelTooltip } = options;
  if (fieldSize !== undefined || fieldLabelBehavior !== undefined || fieldLabelTooltip !== undefined) {
    app.provide(fieldContextKey, {
      size: fieldSize,
      labelBehavior: fieldLabelBehavior,
      labelTooltip: fieldLabelTooltip,
    });
  }

  if (options.buttonDefaults !== undefined) {
    app.provide(buttonContextKey, options.buttonDefaults);
  }
  if (options.iconButtonSize !== undefined) {
    app.provide(iconButtonContextKey, { size: options.iconButtonSize });
  }
  if (options.sliderDefaults !== undefined) {
    app.provide(sliderContextKey, options.sliderDefaults);
  }
  if (options.listItemDefaults !== undefined) app.provide(listItemContextKey, options.listItemDefaults);
  if (options.menuColor !== undefined) app.provide(menuDefaultsContextKey, { color: options.menuColor });
}
