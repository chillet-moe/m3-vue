---
title: 预设预览
---

<script setup>
import PresetPreview from '../../.vitepress/components/PresetPreview.vue';
</script>

# 预设预览

切换预设后，选择尺寸和密度，对比单行字段、按钮和 Chip。比较时，所有控件都会应用相同的尺寸。清空 Select 的值，或切换 Chip 的状态，即可比较状态变化前后的轮廓。

使用工具栏中的“自定义”查看继承的尺寸、覆盖单项设置并复制生成的代码。切换预设时，显式组件覆盖项仍会生效；使用“重置”比较未修改的预设。

编辑器、工作区设置和导出任务场景组合展示了字段、选择控件、操作和进度指示器。打开 Dialog、BottomSheet 和 SideSheet，也可比较它们的间距。各组件示例位于这些场景之后。

<PresetPreview />

安装和覆盖规则请参阅[定制](./styling)。
