---
title: Material Shape Paths
---

<script setup lang="ts">
import MaterialShapePathsPreview from '../demos/material-shape-paths/MaterialShapePathsPreview.vue';
import MaterialShapePathsPreviewSrc from '../demos/material-shape-paths/MaterialShapePathsPreview.vue?raw';
</script>

# Material Shape Paths

Import the shapes you use by name from `@chillet/m3-vue`. Each export is an SVG path string for the `d` attribute. Use `viewBox="0 0 432 432"` for full-size paths and `viewBox="0 0 48 48"` for the `pathAnimatableSmall…` set.

```vue
<script setup lang="ts">
import { pathAnimatableSmallSunny } from '@chillet/m3-vue';
</script>

<template>
  <svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true">
    <path :d="pathAnimatableSmallSunny" fill="currentColor" />
  </svg>
</template>
```

## Preview

<DemoContainer :src="MaterialShapePathsPreviewSrc" :viewport="false"><MaterialShapePathsPreview /></DemoContainer>

The [full-size paths](https://github.com/KTibow/m3-svelte/blob/main/src/lib/misc/shapesAnimatable.ts) and [small paths](https://github.com/KTibow/m3-svelte/blob/main/src/lib/misc/shapesAnimatableSmall.ts) are adapted from KTibow's m3-svelte. This package uses the Apache-2.0 license option for that data. See the bundled `THIRD_PARTY_NOTICES.md` for attribution and license text.
