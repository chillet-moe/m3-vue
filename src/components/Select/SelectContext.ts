import type { InjectionKey, MaybeRef } from 'vue';

/** Presentation defaults for descendant Select and Combobox components. */
export interface SelectContext {
  showSelectedIcon?: MaybeRef<boolean | undefined>;
}

export const selectContextKey: InjectionKey<SelectContext> = Symbol('SelectContext');
