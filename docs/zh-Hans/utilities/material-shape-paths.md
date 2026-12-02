---
title: Material Shape 路径
---

<script setup lang="ts">
import MaterialShapePathsPreview from '../../demos/material-shape-paths/MaterialShapePathsPreview.vue';
import MaterialShapePathsPreviewSrc from '../../demos/material-shape-paths/MaterialShapePathsPreview.vue?raw';
</script>

# Material Shape 路径

从 `@chillet/m3-vue` 按名称导入所需形状。每个导出都是可用于 `d` 属性的 SVG 路径字符串。完整尺寸路径使用 `viewBox="0 0 432 432"`，`pathAnimatableSmall…` 系列使用 `viewBox="0 0 48 48"`。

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

## 预览

<DemoContainer :src="MaterialShapePathsPreviewSrc" :viewport="false"><MaterialShapePathsPreview /></DemoContainer>

[完整尺寸路径](https://github.com/KTibow/m3-svelte/blob/main/src/lib/misc/shapesAnimatable.ts)和[小尺寸路径](https://github.com/KTibow/m3-svelte/blob/main/src/lib/misc/shapesAnimatableSmall.ts)改编自 KTibow 的 m3-svelte。本包对这些数据采用 Apache-2.0 许可选项。归属信息和许可证文本请见随包提供的 `THIRD_PARTY_NOTICES.md`。
