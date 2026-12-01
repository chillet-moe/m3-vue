---
title: 开始使用
---

# 开始使用

在 Vue 3（3.5 或更高版本）应用中，导入共享样式和一个预设，然后在应用启动时注册一次插件。预设入口会加载主题样式表。

## 安装

```bash
pnpm add @chillet/m3-vue
```

### 使用 Lightning CSS 时保留局部配色方案

m3-vue 在颜色 Token 中使用 `light-dark()`。如果 Vite 构建使用 Lightning CSS 压缩，且 CSS 目标环境触发了 `light-dark()` 的降级，那么即使深色面板设置了 `color-scheme: dark`，它仍可能显示页面的浅色配色。

如果构建已保留 `light-dark()`，可跳过此步骤。如果这项降级影响了应用，且应用支持的浏览器均可原生处理 `light-dark()`，可以仅排除这项转换，同时保留 CSS 压缩。将 Lightning CSS 添加为开发依赖，以便在 Vite 配置中导入其功能标志。

```bash
pnpm add -D lightningcss
```

将以下选项合并到现有的 `vite.config.ts` 中。

```ts
import { defineConfig } from 'vite';
import { Features } from 'lightningcss';

export default defineConfig({
  build: { cssMinify: 'lightningcss' },
  css: { lightningcss: { exclude: Features.LightDark } },
});
```

## 注册插件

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

注册后，`v-tooltip`、`v-dropdown`、`v-dropdown-menu`、`v-context-menu` 和 `v-focus-ring` 可全局使用。使用插件的 `locale` 和 `messages` 选项配置[本地化](/zh-Hans/guides/localization)。

## 使用组件

```vue
<script setup lang="ts">
import { Button } from '@chillet/m3-vue';
</script>

<template>
  <Button>保存</Button>
</template>
```

## 选择紧凑预设或进行定制

如需紧凑界面，请将默认预设导入项替换为从 `@chillet/m3-vue/presets/compact` 导入的 `compact`，并将其作为 `preset` 传入。它会应用紧凑排版、密度 `-2` 和协调一致的组件尺寸。

请查看[预设预览](./guides/presets)比较布局。

compact 使用外部字段标签。请在表单布局中安排可见标签；若字段没有可见标签，请提供无障碍名称。详见[字段布局](./guides/field-layout#标签行为)。

### 组件默认值

可在 `preset` 旁传入选项以覆盖单个默认值。例如，`{ preset: compact, buttonDefaults: { pressShapeMorph: false } }` 会保留紧凑按钮尺寸，并关闭按压时的形状变化。有关应用级和子树选项，请参阅[覆盖组件默认值](./guides/styling#覆盖组件默认值)。

## 挂载 OverlayHost

使用程序化 `showDialog()` 或 `showSnackbar()` 时，请在应用根部附近渲染一个 `OverlayHost`。在后代组件中，于 setup 期间调用 `const { showDialog, showSnackbar } = useOverlays()`，之后使用 `showDialog(options)` 或 `showSnackbar(options)`。在组件外部，使用 `createOverlayService(host)` 绑定函数。host 会让这些浮层保留在应用的 Vue 上下文中，同时原生 dialog 和 popover 元素仍使用浏览器顶层。

```vue
<script setup lang="ts">
import { OverlayHost, createOverlayHost, provideOverlayHost } from '@chillet/m3-vue';
const overlays = provideOverlayHost(createOverlayHost());
</script>

<template>
  <OverlayHost :host="overlays" />
  <!-- 应用内容 -->
</template>
```

如果只在模板中声明式渲染 `Dialog` 和 `Snackbar`，则无需使用 `OverlayHost`。`M3VuePlugin` 不会自动插入宿主，因为这样会创建单独的 Vue 渲染根或修改使用方应用的根组件。

只挂载一个宿主。缺少宿主时，程序化浮层函数会拒绝执行；宿主卸载时，待处理的调用也会被拒绝。

## 自动导入

如需在 Vue 模板中使用组件而无需逐个导入，请运行 `pnpm add -D unplugin-vue-components`，并在 Vite 配置中添加 `M3VueResolver`。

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
