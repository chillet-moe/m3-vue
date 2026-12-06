---
title: Popover
---

<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@/components/Button';
import { Popover } from '@/components/Popover';

import PopoverDefault from '../../demos/popover/PopoverDefault.vue';
import PopoverDefaultSrc from '../../demos/popover/PopoverDefault.vue?raw';
import PopoverControlled from '../../demos/popover/PopoverControlled.vue';
import PopoverControlledSrc from '../../demos/popover/PopoverControlled.vue?raw';

const props = ref({
  popover: 'auto',
  placement: 'bottom-start',
  matchAnchorWidth: false,
});

const previewOpen = ref(false);
const previewAnchor = ref<HTMLElement>();
</script>

# Popover

Popover 提供通用的锚定式顶层界面，用于展示非菜单、工具提示或模态对话框的自定义内容。

Popover 是可选组件。需要具有简单开关行为、轻触关闭和基础定位的小型锚定面板时，可以使用它。对于更丰富的交互模式，优先选择专用组件，例如 `Menu`、`Tooltip`、`Dialog`、`DatePicker` 或 `TimePicker`；也可以直接组合使用原生 Popover API 和库的样式令牌。

使用 `top` 或 `bottom` placement 时，可添加 `-start` 或 `-end`，让 Popover 对应的行内边缘与锚点对齐。例如，`bottom-start` 会对齐两者的起始边缘。默认值为 `bottom-start`。

`matchAnchorWidth` 默认为 `false`。启用后，Popover 会匹配锚点宽度，并受视口宽度减去 `2rem` 的限制。设置 `--md-popover-max-width` 可进一步限制最大宽度。

<DemoContainer :viewport="false">
  <div style="padding: 2rem; min-block-size: 12rem">
    <span ref="previewAnchor" style="display: inline-flex">
      <Button variant="outlined" @click="previewOpen = !previewOpen">切换弹出层</Button>
    </span>
    <Popover v-bind="props" v-model:open="previewOpen" :anchor-element="previewAnchor" role="dialog" aria-label="弹出层预览">
      <div style="display: grid; gap: 0.5rem; min-inline-size: 12rem">
        <strong>弹出层内容</strong>
        <span style="color: var(--md-sys-color-on-surface-variant)">可用于轻量级锚定面板。</span>
      </div>
    </Popover>
  </div>
</DemoContainer>

## 关闭生命周期

原生弹出层关闭时会触发 `update:open(false)`。之后的 `closed` 事件会等待 Popover 自身的退出动画结束，但不会等待插槽内容内部的动画。关闭期间请保留插槽内容，并在 `closed` 中释放。

## Show API

Popover 已打开时调用 `Popover.show({ source })` 会更新 source，不会关闭并重新打开 Popover，也不会触发开关生命周期。传入相同的 `source` 或省略 `source` 会保留当前 source。CSS 定位优先使用 `anchorName` 和 `anchorElement`；Popover 打开期间 `anchorElement` 变化也可更新位置。

## 自定义原生 Popover {#native-popover}

对带有原生 `popover` 属性的元素使用 `usePopover`，并将其 `toggle` 事件绑定到处理函数，使浏览器关闭弹出层时 Vue 状态也能同步更新。

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { usePopover } from '@chillet/m3-vue';

const open = ref(false);
const popoverRef = ref<HTMLElement>();
const { show, handlePopoverToggle } = usePopover({ open, popoverRef });
</script>

<template>
  <button type="button" @click="show()">显示详情</button>
  <div ref="popoverRef" popover="auto" @toggle="handlePopoverToggle">详情</div>
</template>
```

## 示例

### 默认

<DemoContainer :src="PopoverDefaultSrc" :viewport="false">
  <PopoverDefault />
</DemoContainer>

### 受控模式

<DemoContainer :src="PopoverControlledSrc" :viewport="false">
  <PopoverControlled />
</DemoContainer>

## 浮动表面

共享主题颜色、边框、阴影，以及包含嵌套菜单和对话框的交互式示例，请参阅[浮动表面 token](../utilities/elevation.md#floating-surfaces)。

## 参考

<AnatomyTable scope="popover" />

<ApiTable component="Popover" v-model="props" />

<StyleTokenTable component="Popover" />
