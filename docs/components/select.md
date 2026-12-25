---
title: Select
---

<script setup lang="ts">
import { ref } from 'vue';
import type { SelectModelValue } from '@/components/Select';
import { Select } from '@/components/Select';
import { coffeeOptions } from '../demos/shared/selectOptions';

import SelectVirtual from '../demos/select/SelectVirtual.vue';
import SelectVirtualSrc from '../demos/select/SelectVirtual.vue?raw';

import SelectDefault from '../demos/select/SelectDefault.vue';
import SelectDefaultSrc from '../demos/select/SelectDefault.vue?raw';
import SelectWithoutIcons from '../demos/select/SelectWithoutIcons.vue';
import SelectWithoutIconsSrc from '../demos/select/SelectWithoutIcons.vue?raw';
import SelectFiltering from '../demos/select/SelectFiltering.vue';
import SelectFilteringSrc from '../demos/select/SelectFiltering.vue?raw';
import SelectConfigurations from '../demos/select/SelectConfigurations.vue';
import SelectConfigurationsSrc from '../demos/select/SelectConfigurations.vue?raw';
import FieldSizes from '../demos/shared/FieldSizes.vue';
import FieldSizesSrc from '../demos/shared/FieldSizes.vue?raw';

const props = ref({
  label: 'Coffee',
  size: 'medium',
  labelClearance: undefined,
  labelBehavior: undefined,
  labelTooltip: undefined,
  disabled: false,
  required: false,
  placeholder: 'Choose an option',
  filterable: false,
  filterPlaceholder: 'Filter options',
});

const modelValue = ref<SelectModelValue>(undefined);
</script>

# Select

Select provides an anchored menu for choosing one or many options, with optional icons, filtering, and validation text.

Field spacing belongs to the surrounding layout; preserve its intended density instead of normalizing every field
group to one gap. `labelClearance` accepts a CSS length for local block-start clearance and can inherit a subtree
default from `fieldContextKey`; it adds to any parent gap. See the
[field layout guide](../guides/field-layout#label-clearance).

<DemoContainer>
  <div style="max-inline-size: 22rem;">
    <Select v-bind="props" v-model="modelValue" :options="coffeeOptions" />
  </div>
</DemoContainer>

<AnatomyTable scope="select" />

<ApiTable component="Select" v-model="props" :exclude="['options', 'multiple']" />

Labels follow the shared `fieldDefaults.labelBehavior` default (`floating`, or `external` in compact). Override it with `label-behavior`. External mode omits the visible label and notch, ignores `labelClearance`, and uses `label` as an accessible-name fallback. Enable `label-tooltip` to show the external label on hover or focus. See [Field layout](../guides/field-layout#label-behavior) for labeling and tooltip defaults.

## Menu Appearance

`menuColor` overrides the shared Menu color preference, with `standard` as the fallback. Configure the plugin's
`menuColor` or use `provideM3Defaults({ menuColor })` to share a palette across menus. See [Menu](./menu#color).

### Selected checkmarks

Set `:show-selected-icon="false"` on Select or Combobox to hide checkmarks while keeping the selected background,
leading content, and selection semantics. Rows without leading content reserve no checkmark space and their text
does not shift on selection. This also applies to `SelectItem` rows in a custom `list` slot.

For an application default, use `app.use(M3VuePlugin, { selectDefaults: { showSelectedIcon: false } })`.
For a subtree, call `provideM3Defaults({ selectDefaults: { showSelectedIcon: ref(false) } })` in setup. Direct provision through `selectContextKey` replaces the context object. Precedence is instance prop → subtree defaults →
application defaults → `true`. `provideM3Defaults` inherits omitted fields; refs remain reactive and setting
a preference or prop to `undefined` restores inheritance.

## Virtual lists {#external-virtual-lists}

Select and Combobox automatically virtualize long lists. Pass all options as usual. Only rows near the viewport
are mounted, so a selected option may have no DOM element. Filtering and keyboard navigation still use all
matching options. Virtual rows skip the list-wide filtering transition and keep individual selection animations.

Use `virtual` to force virtualization or `:virtual="false"` to render every matching row. The list mounts on open
and unmounts after the closing animation.

<DemoContainer :src="SelectVirtualSrc"><SelectVirtual /></DemoContainer>

### Custom lists

Providing the `list` slot overrides the built-in renderer, including the `virtual` setting.

The `list` slot replaces only the option rendering. Select retains the Menu surface, scroll container,
selection, filtering, keyboard navigation, and close lifecycle. Render `SelectItem` with each entry's `option`
and its index **in the filtered entries**, keyed by `option.value`. Values must be unique and stable.
`SelectItem` uses the same MenuItem presentation as the built-in list, including icons, selection motion and
endpoint shapes. Its `default`, `leading`, and `trailing` slots receive `{ option, selected }`.

The slot provides:

- `entries`: the complete filtered collection of `{ option, index }`; each entry's `index` refers to the original options.
- `scrollElement`: the scroll element inside the menu surface; use it as the virtualizer's scroll element.
- `open`: whether the popup is open; disable measurement while closed.
- `activeIndex`: the active index in the filtered collection, independent of selection.
- `setScrollToIndex(callback)`: register a virtualizer scroll callback and unregister with `undefined` on unmount.

Keep the full logical result set in `options`. A custom virtualizer owns row measurement and placement.
Reuse the menu scroll container and let Select manage selection.

## Search results and selected labels

`v-model:query` exposes the filter text. Local filtering is the default. With `filterMode="external"`, the caller
loads and supplies the complete current result set; it owns request cancellation and stale-response handling.
`resolveLabel(value)` supplies a label for a selected value absent from those results. Read a reactive label cache
in this synchronous callback; update that cache when asynchronous data arrives. Missing labels fall back to the
string value. Clearing and form submission continue to use the selected values, independent of mounted rows.

## Keyboard and accessibility

The field has `combobox` semantics and controls a `listbox` containing `option` rows. Focus remains in the field.
Arrow keys navigate the full enabled collection with wrapping; Home/End move to its endpoints while open.
Enter selects the active option; Space also selects for non-filterable Select. Escape and Tab close the popup.
Navigation does not select an option. `aria-activedescendant` is present only while the active row is mounted.
Consumers migrating custom DOM queries should use these roles instead of the previous menu item roles.

## Close lifecycle

`update:open(false)` updates the control state as soon as the native menu closes. `closed` follows after the menu's
visual exit completes. Filter state is retained through the exit and reset at `closed`, so the closing menu does not
change its option list or dimensions mid-animation.

## Examples

### Sizes and toolbar alignment

Select and Combobox use the same `extra-small` (32px), `small` (40px), and `medium` (56px) trigger sizes as TextField.
The `size` prop overrides `fieldContextKey`'s `size`, with `medium` as the fallback. Configure `fieldDefaults.size` through
`M3VuePlugin` or use `provideM3Defaults` for a subtree. See [component defaults](/getting-started#component-defaults).

<DemoContainer :src="FieldSizesSrc">
  <FieldSizes />
</DemoContainer>

### Default

<DemoContainer :src="SelectDefaultSrc">
  <SelectDefault />
</DemoContainer>

### Without Icons

<DemoContainer :src="SelectWithoutIconsSrc">
  <SelectWithoutIcons />
</DemoContainer>

### Filtering

<DemoContainer :src="SelectFilteringSrc">
  <SelectFiltering />
</DemoContainer>

### Configurations

<DemoContainer :src="SelectConfigurationsSrc">
  <SelectConfigurations />
</DemoContainer>

## Composable

### useSelect

<SourceApiTable api="useSelect" />
