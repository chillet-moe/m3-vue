---
title: Icon
---

<script setup lang="ts">
import { ref } from 'vue';
import { Icon } from '@/components/Icon';

import IconDefault from '../../demos/icon/IconDefault.vue';
import IconDefaultSrc from '../../demos/icon/IconDefault.vue?raw';

const props = ref({
  name: 'settings',
});
</script>

# Icon

Icon 组件可直接渲染 Material Symbols 名称，便于在整个组件库和文档中复用相同的图标名称。独立图标在默认密度和缩放比例下的尺寸为 24px，不受周围文本大小影响。图标需要跟随周围文本的大小和字重时，请使用 `inline` 变体。

<DemoContainer :viewport="false">
  <div style="display: grid; justify-items: center; gap: 0.75rem;">
    <Icon v-bind="props" />
    <code>{{ props.name }}</code>
  </div>
</DemoContainer>

## 示例

### 默认

<DemoContainer :src="IconDefaultSrc" :viewport="false">
  <IconDefault />
</DemoContainer>

## 尺寸与自定义来源 {#icon-sizing}

使用 `--md-icon-scale`（0.5–2）缩放控件中的自动图标尺寸。若要指定明确尺寸，请设置组件的图标尺寸 token，或为单个 Icon 传入 `size`。行内图标默认使用 `1em`。

若 SVG 源文件自身带有留白，可将 `contentRatio` 设为画布中可见内容的标称占比（0.1–1）。Material Symbols 默认值为 5/6，SVG 插槽默认值为 1。可在同一来源图标共用的包装元素上设置 `--md-icon-content-ratio`，也可在单个实例上覆盖。校准会围绕中心缩放图形，同时保留布局框和点击目标。

```vue
<Icon :content-ratio="0.75">
  <svg viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="12" r="9" />
  </svg>
</Icon>
```

使用[图标尺寸演示](../guides/icon-sizing)对比尺寸和来源校准。

## 参考

<AnatomyTable scope="icon" />

<ApiTable component="Icon" v-model="props" />

<StyleTokenTable component="Icon" />
