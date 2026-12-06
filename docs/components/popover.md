---
title: Popover
---

<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@/components/Button';
import { Popover } from '@/components/Popover';

import PopoverDefault from '../demos/popover/PopoverDefault.vue';
import PopoverDefaultSrc from '../demos/popover/PopoverDefault.vue?raw';
import PopoverControlled from '../demos/popover/PopoverControlled.vue';
import PopoverControlledSrc from '../demos/popover/PopoverControlled.vue?raw';

const props = ref({
  popover: 'auto',
  placement: 'bottom-start',
  matchAnchorWidth: false,
});

const previewOpen = ref(false);
const previewAnchor = ref<HTMLElement>();
</script>

# Popover

Popover provides a generic anchored top-layer surface for authored content that is not a menu, tooltip, or modal dialog.

Popover is optional. Use it when you need a small anchored panel with simple open/close behavior, light dismiss, and basic positioning. For richer interaction patterns, prefer a purpose-built component such as `Menu`, `Tooltip`, `Dialog`, `DatePicker`, or `TimePicker`, or compose directly with the native Popover API and the library's styling tokens.

For `top` and `bottom` placements, append `-start` or `-end` to align the Popover's corresponding inline edge with the anchor. For example, `bottom-start` aligns the start edges. The default is `bottom-start`.

`matchAnchorWidth` defaults to `false`. When enabled, the Popover matches the anchor's width and is limited by the viewport width minus `2rem`. Set `--md-popover-max-width` to impose a further maximum width.

<DemoContainer :viewport="false">
  <div style="padding: 2rem; min-block-size: 12rem">
    <span ref="previewAnchor" style="display: inline-flex">
      <Button variant="outlined" @click="previewOpen = !previewOpen">Toggle popover</Button>
    </span>
    <Popover v-bind="props" v-model:open="previewOpen" :anchor-element="previewAnchor" role="dialog" aria-label="Popover preview">
      <div style="display: grid; gap: 0.5rem; min-inline-size: 12rem">
        <strong>Popover content</strong>
        <span style="color: var(--md-sys-color-on-surface-variant)">Use it for lightweight anchored panels.</span>
      </div>
    </Popover>
  </div>
</DemoContainer>

## Close lifecycle

`update:open(false)` is emitted when the native popover closes. The later `closed` event waits for Popover-owned exit
motion to finish, but does not wait for animations inside slot content. Keep slot payload available while closing and
release it from `closed`.

## Show API

Calling `Popover.show({ source })` while open updates the source without closing and reopening the Popover or triggering
its open or close lifecycle. Repeating the same `source`, or omitting it, keeps the current source. `anchorName` and
`anchorElement` take precedence for CSS positioning; changes to `anchorElement` can update the position while open.

## Examples

### Default

<DemoContainer :src="PopoverDefaultSrc" :viewport="false">
  <PopoverDefault />
</DemoContainer>

### Controlled

<DemoContainer :src="PopoverControlledSrc" :viewport="false">
  <PopoverControlled />
</DemoContainer>

## Floating surface

See [floating surface tokens](../utilities/elevation.md#floating-surfaces) for shared theme colors, borders, shadows, and an interactive example with nested menus and dialogs.

## Custom native popover {#native-popover}

Use `usePopover` with a ref to an element that has a native `popover` attribute. Bind its `toggle` event so browser dismissal updates your open state.

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { usePopover } from '@chillet/m3-vue';

const open = ref(false);
const popoverRef = ref<HTMLElement>();
const { show, handlePopoverToggle } = usePopover({ open, popoverRef });
</script>

<template>
  <button type="button" @click="show()">Show details</button>
  <div ref="popoverRef" popover="auto" @toggle="handlePopoverToggle">Details</div>
</template>
```

## Reference

<AnatomyTable scope="popover" />

<ApiTable component="Popover" v-model="props" />

<StyleTokenTable component="Popover" />
