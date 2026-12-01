---
title: Getting Started
---

# Getting Started

In a Vue 3 application (3.5 or later), import the shared styles and one preset, then register the plugin once at startup. The preset entry loads its theme stylesheet.

## Install

```bash
pnpm add @chillet/m3-vue
```

### Preserve local color schemes with Lightning CSS

m3-vue uses `light-dark()` in its color tokens. If your Vite build uses Lightning CSS for minification and its CSS target triggers a fallback for `light-dark()`, a dark panel on a light page can keep the page's light colors even when the panel sets `color-scheme: dark`.

If your build already preserves `light-dark()`, skip this step. If the fallback affects your app and your supported browsers handle `light-dark()` natively, you can exclude just this conversion while keeping CSS minification enabled. Add Lightning CSS as a development dependency so your Vite config can import its feature flags.

```bash
pnpm add -D lightningcss
```

Merge these options into your existing `vite.config.ts`.

```ts
import { defineConfig } from 'vite';
import { Features } from 'lightningcss';

export default defineConfig({
  build: { cssMinify: 'lightningcss' },
  css: { lightningcss: { exclude: Features.LightDark } },
});
```

## Register The Plugin

```ts
import { createApp } from 'vue';
import { M3VuePlugin } from '@chillet/m3-vue';
import App from './App.vue';

import '@chillet/m3-vue/style.css';
import { defaultPreset } from '@chillet/m3-vue/presets/default';

const app = createApp(App);

app.use(M3VuePlugin, { preset: defaultPreset });
app.mount('#app');
```

After registration, `v-tooltip`, `v-dropdown`, `v-dropdown-menu`, `v-context-menu`, and `v-focus-ring` are available globally.
Use the plugin's `locale` and `messages` options to configure [localization](/guides/localization).

## Use Components

```vue
<script setup lang="ts">
import { Button } from '@chillet/m3-vue';
</script>

<template>
  <Button>Save</Button>
</template>
```

## Choose compact or customize

For a compact interface, replace the default preset import with `compact` from `@chillet/m3-vue/presets/compact` and pass it as `preset`. It applies compact typography, density -2 and coordinated component sizes. See [Preset preview](./guides/presets) to compare the layouts.

Compact uses external field labels. Arrange visible labels in your form layout, or provide an accessible name for fields without a visible label. See [Field layout](./guides/field-layout#label-behavior).

### Component defaults

Pass options alongside `preset` to override individual defaults. For example, `{ preset: compact, buttonDefaults: { pressShapeMorph: false } }` keeps the compact button size and disables shape changes on press. See [Override component defaults](./guides/styling#override-component-defaults) for application and subtree options.

## Mount The Overlay Host

Render one `OverlayHost` near the root of the application when using the programmatic `showDialog()` or
`showSnackbar()` functions. In descendant components, call `const { showDialog, showSnackbar } = useOverlays()` during setup, then use `showDialog(options)` or `showSnackbar(options)`. Outside components, bind once with `createOverlayService(host)`. The host keeps those overlays inside the application's Vue context while the native
dialog and popover elements use the browser top layer.

```vue
<script setup lang="ts">
import { OverlayHost, createOverlayHost, provideOverlayHost } from '@chillet/m3-vue';
const overlays = provideOverlayHost(createOverlayHost());
</script>

<template>
  <OverlayHost :host="overlays" />
  <!-- Your application content -->
</template>
```

`OverlayHost` is not required when `Dialog` and `Snackbar` are only rendered declaratively in templates.
`M3VuePlugin` does not insert the host automatically, because doing so would create a separate Vue rendering root or
modify the consuming application's root component.

Mount exactly one host. The programmatic overlay functions reject if it is missing, and pending calls reject if it
is unmounted.

## Auto Import

To use components in Vue templates without importing each one, run `pnpm add -D unplugin-vue-components` and add `M3VueResolver` to your Vite config.

```ts
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import Components from 'unplugin-vue-components/vite';
import { M3VueResolver } from '@chillet/m3-vue';

export default defineConfig({
  plugins: [
    vue(),
    Components({
      resolvers: [M3VueResolver()],
    }),
  ],
});
```
