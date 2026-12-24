import type { ComputedRef, InjectionKey, ObjectDirective, Ref } from 'vue';
import type { UseSelectReturn } from '@/composables/selectTypes';

/** Internal presentation bridge; Select remains the only selection/navigation owner. */
export const selectItemContextKey: InjectionKey<
  Pick<UseSelectReturn, 'useOptionProps' | 'isOptionSelected'> & {
    externalWindow: Readonly<Ref<boolean>>;
    activeIndex: ComputedRef<number>;
    reveal: ObjectDirective<HTMLElement, () => void>;
    showSelectedIcon: ComputedRef<boolean>;
  }
> = Symbol('m3-select');
