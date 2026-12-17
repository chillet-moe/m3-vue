<script setup lang="ts">
import { computed, provide, type FunctionalComponent } from 'vue';
import { useTabs } from '@/composables/useTabs';
import { useShape, type M3Shape } from '@/styles/shape';
import { tabsContextKey } from './TabsContext';

export type TabsVariant = 'navigation' | 'line';
export type TabsSize = 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
export type TabsNavigationSize = Exclude<TabsSize, 'large' | 'extra-large'>;
export type TabsMode = 'auto' | 'fixed' | 'scrollable';

export type TabsProps = {
  /** Whether the line variant shows a divider below the tab list. @default false */
  divider?: boolean;

  /** Whether the line variant divider spans the full width of the Tabs root. @default false */
  dividerFullWidth?: boolean;

  /** Corner style; inherits the shared shape default. */
  shape?: M3Shape;

  /** Layout mode for the tab list. @default 'auto' */
  mode?: TabsMode;

  /** The orientation of the tab list. @default 'horizontal' */
  orientation?: 'horizontal' | 'vertical';

  /** Whether arrow-key navigation loops. @default true */
  loop?: boolean;

  /** Whether focusing a trigger selects it. @default true */
  selectWhenFocused?: boolean;
} & (
  | {
      /** Visual variant of the tabs. @default 'navigation' */
      variant?: TabsVariant;
      /** Defaults to small for navigation and medium for line. Only line supports large and extra-large. */
      size?: TabsNavigationSize;
    }
  | { variant: 'line'; size?: TabsSize }
);

const props = withDefaults(defineProps<TabsProps>(), {
  variant: 'navigation',
  divider: false,
  dividerFullWidth: false,
  mode: 'auto',
  orientation: 'horizontal',
  loop: true,
  selectWhenFocused: true,
});

const modelValue = defineModel<string>();

defineSlots<{
  /** Tabs content: Tab triggers and TabPanel components. */
  default(props: { value: string | undefined }): any;
}>();

const shape = useShape(() => props.shape);
const tabs = useTabs({
  value: () => modelValue.value,
  onValueChange: (v) => {
    modelValue.value = v;
  },
  orientation: () => props.orientation,
  loop: () => props.loop,
  selectWhenFocused: () => props.selectWhenFocused,
});

// Keep selection updates out of the slot render unless it reads the selected value.
const slotProps = {
  get value() {
    return tabs.value.value;
  },
};

const Content: FunctionalComponent = (_, { slots }) => slots.default?.();

provide(tabsContextKey, {
  hasLineIndicator: computed(() => props.variant === 'line'),
  value: tabs.value,
  orientation: tabs.orientation,
  triggerListAttrs: tabs.triggerListAttrs,
  getTriggerAttrs: tabs.getTriggerAttrs,
  getPanelAttrs: tabs.getPanelAttrs,
});
</script>

<template>
  <div
    class="m3-tabs"
    data-scope="tabs"
    data-part="root"
    data-m3-shape
    :data-shape="shape"
    :data-variant="props.variant"
    :data-divider="props.variant === 'line' && props.divider ? true : undefined"
    :data-divider-full-width="props.variant === 'line' && props.divider && props.dividerFullWidth ? true : undefined"
    :data-size="props.size ?? (props.variant === 'line' ? 'medium' : 'small')"
    :data-mode="props.mode"
    :data-orientation="tabs.orientation.value"
  >
    <Content><slot v-bind="slotProps" /></Content>
  </div>
</template>

<style src="./Tabs.css"></style>
