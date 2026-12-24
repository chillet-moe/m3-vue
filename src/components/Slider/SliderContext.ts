import type { InjectionKey, MaybeRef } from 'vue';
import type { SliderProps } from './Slider.vue';

/** Appearance or interaction defaults for descendant Slider components. */
export interface SliderContext {
  appearance?: MaybeRef<SliderProps['appearance']>;
  wheel?: MaybeRef<boolean | undefined>;
  valueIndicator?: MaybeRef<boolean | undefined>;
  size?: MaybeRef<SliderProps['size']>;
}

export const sliderContextKey: InjectionKey<SliderContext> = Symbol('SliderContext');
