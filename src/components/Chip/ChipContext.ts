import type { InjectionKey, MaybeRef } from 'vue';
import type { ChipProps } from './Chip.vue';

export type ChipContext = {
  [K in 'size' | 'shape' | 'elevated' | 'selectedIcon']?: MaybeRef<ChipProps[K]>;
};

export const chipContextKey: InjectionKey<ChipContext> = Symbol('ChipContext');
