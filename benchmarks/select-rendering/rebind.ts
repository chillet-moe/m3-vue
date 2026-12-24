import type { ObjectDirective } from 'vue';
import type { UseSelectReturn } from '@/composables/selectTypes';

type Props = ReturnType<UseSelectReturn['optionProps']>;

// Vue doesn't call the old function ref with null when patching a reused component.
// Release its previous identity before registering this button for the new value.
export function recyclingProps(getProps: () => Props) {
  let previous: Props | undefined;
  return () => {
    const next = getProps();
    if (previous && previous.id !== next.id) previous.ref(null);
    previous = next;
    return next;
  };
}

export const vRebind: ObjectDirective<HTMLElement, string | number> = {
  beforeUpdate(el, { value, oldValue }) {
    if (value !== oldValue) el.querySelectorAll(':scope > .ripple').forEach((node) => node.remove());
  },
};
