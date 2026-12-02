---
title: 海拔层级与浮动表面
---

<script setup lang="ts">
import ElevationLevels from '../../demos/elevation/ElevationLevels.vue';
import OverlaySurfaces from '../../demos/elevation/OverlaySurfaces.vue';
import OverlaySurfacesSrc from '../../demos/elevation/OverlaySurfaces.vue?raw';
import ElevationLevelsSrc from '../../demos/elevation/ElevationLevels.vue?raw';
</script>

# 海拔层级与浮动表面

此组件库以 CSS 自定义属性导出 Material 3 海拔层级 token。可将它们用于自定义表面；为库中已有组件设置样式时，优先使用组件专属的海拔 token。

<DemoContainer :src="ElevationLevelsSrc" :viewport="false"><ElevationLevels /></DemoContainer>

导入 `@chillet/m3-vue/style.css` 即可使用共享海拔层级。每个 token 都提供完整的 `box-shadow` 值。请搭配表面颜色使用：

```css
.surface {
  background: var(--md-sys-color-surface-container-low);
  border-radius: 1rem;
  box-shadow: var(--md-sys-elevation-level1);
}

.surface:hover {
  box-shadow: var(--md-sys-elevation-level2);
}
```

## 建议含义

| Token                       | 常见用途                 |
| --------------------------- | ------------------------ |
| `--md-sys-elevation-level0` | 平面静置表面             |
| `--md-sys-elevation-level1` | 略微抬高的控件和卡片     |
| `--md-sys-elevation-level2` | 悬停表面                 |
| `--md-sys-elevation-level3` | Snackbar                 |
| `--md-sys-elevation-level4` | 拖动中或强调程度较高表面 |
| `--md-sys-elevation-level5` | 强调程度最高的表面       |

## 优先使用语义化 Token

内置组件通常会提供自己的海拔变量，并已将状态变化映射到系统层级。

```css
.custom-dialog-theme {
  --md-dialog-container-elevation: var(--md-sys-elevation-level4);
}
```

## 浮动表面 {#floating-surfaces}

Menu、Popover（包括 Select 和 Combobox 下拉菜单）、丰富 Tooltip 与 Dialog 共用 `--md-overlay-*` 约定。普通 Tooltip 保留反色表面；贴边 Sheet 保留其贴附边缘的样式。

<DemoContainer :src="OverlaySurfacesSrc" :viewport="false"><OverlaySurfaces /></DemoContainer>

| Token                               | 默认值 / 作用                                                                                        |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `--md-overlay-menu-color`           | Menu：浅色主题使用 surface-container-low，深色主题使用 surface-container-high                        |
| `--md-overlay-container-color`      | Popover、下拉菜单、丰富 Tooltip：浅色主题使用 surface-container，深色主题使用 surface-container-high |
| `--md-overlay-modal-color`          | Dialog：浅色主题使用 surface-container-high，深色主题使用 surface-container-highest                  |
| `--md-overlay-on-container-color`   | 自定义表面的 on-surface 文本色                                                                       |
| `--md-overlay-border-width`         | 1px                                                                                                  |
| `--md-overlay-border-color`         | 浅色主题为 8% 黑色，深色主题为 12% 白色                                                              |
| `--md-overlay-shadow-key-color`     | 浅色主题为 8% 黑色，深色主题为 38% 黑色                                                              |
| `--md-overlay-shadow-ambient-color` | 浅色主题为 4% 黑色，深色主题为 32% 黑色                                                              |
| `--md-overlay-elevation`            | `0 2px 6px` 近层阴影 + `0 8px 24px` 扩散阴影                                                         |
| `--md-overlay-modal-elevation`      | `0 4px 8px` 近层阴影 + `0 12px 32px` 扩散阴影                                                        |

浮动表面的形状使用 `--md-shape-popover` 和 `--md-shape-overlay`。如需调整阴影，请覆盖浮动表面海拔 token。

在主题根节点覆盖共享 token。颜色值可以使用 `light-dark()`，从而也能响应局部 `color-scheme`。如果要在子树中根据阴影颜色派生新的海拔值，也要在该处重新声明海拔 token：CSS 自定义属性引用会在声明处解析。

```css
:root {
  --md-overlay-border-color: light-dark(rgb(0 0 0 / 6%), rgb(255 255 255 / 14%));
}

/* 使用方自有的原生 dialog 也采用相同约定。 */
dialog.settings {
  background: var(--md-overlay-modal-color);
  background-clip: padding-box;
  color: var(--md-overlay-on-container-color);
  border: var(--md-overlay-border-width) solid var(--md-overlay-border-color);
  border-radius: var(--md-shape-overlay);
  box-shadow: var(--md-overlay-modal-elevation);
}
```

仍可覆盖组件颜色、形状和海拔。若要单独设置边框，请使用 `--md-menu-container-border-color`、`--md-popover-container-border-color`、`--md-dialog-container-border-color` 或 `--md-rich-tooltip-container-border-color`。

自定义浮动表面请使用 `background-clip: padding-box`，使表面填充避开半透明边框，让边框能在背景上清晰显示。
