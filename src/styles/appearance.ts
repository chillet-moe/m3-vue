import type { InjectionKey, MaybeRef } from 'vue';

export type M3Appearance = 'standard' | 'expressive';
export interface M3AppearanceContext {
  appearance?: MaybeRef<M3Appearance | undefined>;
}

/** Shared visual preference for Select/Combobox, ListItem, and Slider. */
export const appearanceContextKey: InjectionKey<M3AppearanceContext> = Symbol('M3AppearanceContext');
