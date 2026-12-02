---
title: Tooltip
---

<script setup lang="ts">
import { ref } from 'vue';
import { Tooltip } from '@/components/Tooltip';

import TooltipDefault from '../../demos/tooltip/TooltipDefault.vue';
import TooltipDefaultSrc from '../../demos/tooltip/TooltipDefault.vue?raw';
import TooltipVariants from '../../demos/tooltip/TooltipVariants.vue';
import TooltipVariantsSrc from '../../demos/tooltip/TooltipVariants.vue?raw';
import TooltipPopoverTypes from '../../demos/tooltip/TooltipPopoverTypes.vue';
import TooltipPopoverTypesSrc from '../../demos/tooltip/TooltipPopoverTypes.vue?raw';

const props = ref({
  variant: 'plain',
  popover: 'hint',
});

const content = ref('Tooltip');
</script>

# Tooltip

Tooltip 提供通用的工具提示界面，支持纯文本和丰富内容样式，并可控制底层弹出层行为。

<DemoContainer :viewport="false">
  <Tooltip v-bind="props">{{ content }}</Tooltip>
</DemoContainer>

### 默认

<DemoContainer :src="TooltipDefaultSrc" :viewport="false">
  <TooltipDefault />
</DemoContainer>

### 变体

<DemoContainer :src="TooltipVariantsSrc" :viewport="false">
  <TooltipVariants />
</DemoContainer>

### 弹出层类型

<DemoContainer :src="TooltipPopoverTypesSrc" :viewport="false">
  <TooltipPopoverTypes />
</DemoContainer>

## 操作提示 {#action-tooltips}

操作组件可通过 `title` 快速设置文本提示。该标题由库的 tooltip 行为渲染，不会传递给 DOM，因此不会显示原生 HTML 提示。

简单操作标题共用一个非交互式提示层。只有在首次悬停、键盘聚焦或长按操作时，才会延迟创建提示层及其锚点，因此未打开的操作不会分配提示 DOM 或每个触发器的事件监听器。共享提示层会跟随当前操作，并在该操作树卸载时释放。

```vue
<Button title="保存更改">保存</Button>

<IconButton icon="settings" title="设置" />

<FloatingActionButton icon="edit" title="撰写" />
```

以下组件支持此行为：

- `Button`
- `IconButton`
- `FloatingActionButton`

对于仅图标操作，如果未提供 `aria-label` 或 `aria-labelledby`，`title` 也会用作备用可访问名称。

```vue
<IconButton icon="settings" title="设置" />

<!-- 可访问名称相同，但提示文本不同。 -->
<IconButton icon="settings" aria-label="打开设置" title="设置" />
```

需要丰富或可交互内容、引用提示层、自定义位置或不同交互选项时，请使用 `v-tooltip`。自定义的丰富提示层会保留自身的 DOM、焦点和交互生命周期，不使用共享的简单标题运行时。

```vue
<Button v-tooltip="'#save-tip'">保存</Button>

<Tooltip id="save-tip" variant="rich">
  保存当前草稿并继续编辑。
</Tooltip>
```

完整指令 API 请参阅 [v-tooltip](/zh-Hans/directives/tooltip)。

## 大型列表的 Tooltip {#delegated-tooltips}

对于包含许多触发器且内容不可交互的场景，可使用 `useDelegatedTooltip`。传入容器、在所属 document 内唯一的 ID 前缀、返回提示内容（或 `null`）的函数，以及查找触发器的函数。然后为返回的每个 slot 渲染一个 Tooltip。

```vue
<script setup lang="ts">
import { ref, useId } from 'vue';
import { Tooltip, useDelegatedTooltip } from '@chillet/m3-vue';

const container = ref<HTMLElement>();
const { tooltipSlots } = useDelegatedTooltip(
  container,
  useId(),
  (anchor) => anchor.dataset.tooltip ?? null,
  (target) => (target instanceof Element ? target.closest<HTMLElement>('[data-tooltip]') : null),
);
</script>

<template>
  <div ref="container">
    <button type="button" data-tooltip="保存文档">保存</button>
    <button type="button" data-tooltip="打开文档">打开</button>
    <Tooltip v-for="slot in tooltipSlots" :id="slot.id" :key="slot.id" popover="hint">
      {{ slot.tooltip }}
    </Tooltip>
  </div>
</template>
```

每个 slot 的 `tooltip` 类型与内容函数的返回类型一致，因此也可以渲染结构化数据。如果列表更新改变了当前触发器的内容，请在 DOM 更新后调用返回的 `refreshTooltip()`。对于交互式内容，请在每个触发器上使用 [v-tooltip](../directives/tooltip)。

## 浮动表面

共享主题颜色、边框、阴影，以及包含嵌套菜单和对话框的交互式示例，请参阅[浮动表面 token](../utilities/elevation.md#floating-surfaces)。

## 参考

<AnatomyTable scope="tooltip" />

<ApiTable component="Tooltip" v-model="props" />

<StyleTokenTable component="Tooltip" />
