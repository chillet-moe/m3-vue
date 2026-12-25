---
title: Dialog
---

<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';

import DialogDefault from '../demos/dialog/DialogDefault.vue';
import DialogDefaultSrc from '../demos/dialog/DialogDefault.vue?raw';
import DialogWithIcon from '../demos/dialog/DialogWithIcon.vue';
import DialogWithIconSrc from '../demos/dialog/DialogWithIcon.vue?raw';

const props = ref({
  closeOnBackdrop: true,
  width: undefined,
  height: undefined,
});

const open = ref(false);
</script>

# Dialog

Dialog provides a modal surface with headline, body, icon, and action slots built on the native `<dialog>` element.

Dialog actions default to text buttons, including the primary, confirmation, final, and destructive actions. Express their
hierarchy through clear labels, order, and position rather than filled, tonal, or outlined containers.

<DemoContainer :viewport="false">
  <Button @click="open = true">Open dialog</Button>

  <Dialog class="vp-raw" v-bind="props" v-model:open="open">
    <template #headline>Delete file?</template>
    The file will be permanently removed from your workspace.
    <template #actions>
      <Button variant="text" @click="open = false">Cancel</Button>
      <Button variant="text" @click="open = false">Delete</Button>
    </template>
  </Dialog>
</DemoContainer>

## Close lifecycle

`update:open(false)` and `close` are emitted when the native dialog closes. Use them to update application state that
controls whether the dialog is open. `closed` is emitted later, after the Dialog-owned visual exit—including its
backdrop—has finished, with the same native dialog return value as `close`. It does not wait for animations inside slot
content. With no motion or reduced motion, `closed` follows asynchronously without waiting for a timeout.
Page scrolling stays locked through the visual exit.

Keep slot data available during the exit and release it from `closed`:

```vue
<script setup lang="ts">
import { ref, shallowRef } from 'vue';

const open = ref(false);
const selectedItem = shallowRef<{ name: string } | null>(null);

function requestClose() {
  open.value = false;
}

function clearDialogContent() {
  selectedItem.value = null;
}
</script>

<template>
  <Dialog v-model:open="open" @closed="clearDialogContent">
    <template #headline>{{ selectedItem?.name }}</template>
    <Button variant="text" @click="requestClose">Close</Button>
  </Dialog>
</template>
```

## Size

Use `width` and `height` props to control the dialog surface size. `width` accepts lengths as well as intrinsic keywords such as `auto` or `fit-content`; both dimensions stay clamped to the viewport.

```vue
<Dialog width="28rem" height="36rem" />
<Dialog width="fit-content" />
```

For stylesheet-level customization, set `--md-dialog-container-width` or `--md-dialog-container-height` on the `Dialog` root. The root native `<dialog>` remains fullscreen so backdrop clicks and modal positioning keep working, while these tokens control the inner surface.

```vue
<Dialog class="wide-dialog" />
```

```css
.wide-dialog {
  --md-dialog-container-width: 40rem;
  --md-dialog-container-height: 36rem;
}
```

## Scrollable content

The content part preserves common descendant visual overflow at its block edges while remaining independently
scrollable. See [Scrollable Content Visual Overflow](/guides/scrollable-content-visual-overflow) for the shared Dialog
and sheet contract and its customization token.

## Examples

### Default

<DemoContainer :src="DialogDefaultSrc" :viewport="false">
  <DialogDefault />
</DemoContainer>

### With Icon

<DemoContainer :src="DialogWithIconSrc" :viewport="false">
  <DialogWithIcon />
</DemoContainer>

## Floating surface

See [floating surface tokens](../utilities/elevation.md#floating-surfaces) for shared theme colors, borders, shadows, and an interactive example with nested menus and dialogs.

## Custom native dialog {#custom-native-dialog}

Use `useNativeDialog` in component setup to connect a native `<dialog>` to a writable open ref. Let the composable
open and close the element through the ref or its `showModal()` and `close(returnValue?)` methods. Bind the native
event handlers so Escape, backdrop clicks, focus restoration, and native close all work with the same state.

```vue
<script setup lang="ts">
import { useNativeDialog } from '@chillet/m3-vue';
import { ref, useTemplateRef } from 'vue';

const open = ref(false);
const dialogRef = useTemplateRef<HTMLDialogElement>('dialog');
const { showModal, close, onBeforeToggle, onCancel, onClose, onBackdropClick } = useNativeDialog({
  dialogRef,
  open,
});
</script>

<template>
  <button @click="showModal()">Show details</button>
  <dialog
    ref="dialog"
    aria-label="Details"
    @beforetoggle="onBeforeToggle"
    @cancel="onCancel"
    @close="onClose"
    @click="onBackdropClick"
  >
    <p>Changes are saved automatically.</p>
    <button autofocus @click="close()">Close</button>
  </dialog>
</template>
```

`closeOnBackdrop` and `lockScroll` default to `true` and accept a boolean, ref, or getter. Use `onCancel(event)` to
handle native cancellation, including calling `event.preventDefault()` to keep the dialog open. `onClose(returnValue,
event)` runs when the native dialog closes. `onClosed(returnValue)` runs after its exit motion and the release of
its scroll lock.

Supply your own CSS for motion. For a CSS transition, keep the dialog in the top layer through the exit with
`allow-discrete` transitions on `display` and `overlay`. The composable waits for motion on the dialog and its
backdrop. For a full-viewport dialog with an inner surface, pass its ref as `surfaceRef` so the composable can track
its motion and make it inert during exit. Use `exitElements` to include other elements you animate as part of the exit.

## Reference

<AnatomyTable scope="dialog" />

<ApiTable component="Dialog" v-model="props" />

<StyleTokenTable component="Dialog" />
