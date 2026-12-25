---
title: Combobox
---

<script setup lang="ts">
import { ref } from 'vue';
import type { SelectModelValue } from '@/components/Select';
import { Combobox } from '@/components/Combobox';
import { stateOptions } from '../demos/shared/selectOptions';

import ComboboxDefault from '../demos/combobox/ComboboxDefault.vue';
import ComboboxDefaultSrc from '../demos/combobox/ComboboxDefault.vue?raw';
import ComboboxMultiSelect from '../demos/combobox/ComboboxMultiSelect.vue';
import ComboboxMultiSelectSrc from '../demos/combobox/ComboboxMultiSelect.vue?raw';

const props = ref({
  label: 'State',
  labelClearance: undefined,
  labelBehavior: undefined,
  labelTooltip: undefined,
  disabled: false,
  required: false,
  placeholder: 'Choose a state',
  filterPlaceholder: 'Filter states',
});

const modelValue = ref<SelectModelValue>(undefined);
</script>

# Combobox

Combobox combines free-form text entry with option picking, making it useful for searchable single- and multi-select flows.

Combobox shares Select's size and menu-color preferences; see [Select](./select#sizes-and-toolbar-alignment) for sizes
and [Menu Appearance](./select#menu-appearance) for colors. Its `labelClearance` prop inherits from `fieldContextKey`. Preserve the surrounding layout's
intended density and add clearance only when its floating label needs it. See the
[field layout guide](../guides/field-layout#label-clearance).

<DemoContainer>
  <div style="max-inline-size: 22rem;">
    <Combobox v-bind="props" v-model="modelValue" :options="stateOptions" />
  </div>
</DemoContainer>

<ApiTable component="Combobox" v-model="props" :exclude="['options', 'multiple']" />

`Combobox` forwards Select's `closed` event after its dropdown menu finishes exiting. Use it instead of
`update:open(false)` when releasing data used by option slots.

::: info
Combobox wraps Select and shares its `select` scope. See [Select Anatomy](./select).
:::

`showSelectedIcon` and `selectDefaults` are shared with Select; see [selected checkmarks](./select#selected-checkmarks).

Labels follow the shared `fieldDefaults.labelBehavior` default (`floating`, or `external` in compact). Override it with `label-behavior`. External mode omits the visible label and notch, ignores `labelClearance`, and uses `label` as an accessible-name fallback. Enable `label-tooltip` to show the external label on hover or focus. See [Field layout](../guides/field-layout#label-behavior) for labeling and tooltip defaults.

## Virtual lists and external search

Combobox automatically virtualizes long lists. Use `virtual` to force virtualization or `:virtual="false"`
to keep every match mounted while open. Filtering and keyboard navigation use the full result set while
focus stays in the input. See [virtual lists and custom rendering](./select#external-virtual-lists) and
[external search and selected labels](./select#search-results-and-selected-labels).

## Examples

### Default

<DemoContainer :src="ComboboxDefaultSrc">
  <ComboboxDefault />
</DemoContainer>

### Multiple Selection

<DemoContainer :src="ComboboxMultiSelectSrc">
  <ComboboxMultiSelect />
</DemoContainer>

## Composable

`Combobox` shares the same composable as `Select`.

### useSelect

<SourceApiTable api="useSelect" />
