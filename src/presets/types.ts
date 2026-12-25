import type { M3ComponentDefaultsOptions } from '../defaults';

export type M3Preset = {
  name: 'default' | 'compact';
  typography: 'default' | 'compact';
  density: number;
  defaults: M3ComponentDefaultsOptions;
};
