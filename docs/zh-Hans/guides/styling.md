<script setup lang="ts">
import LocalButtonColors from '../../demos/guides/LocalButtonColors.vue';
import LocalButtonColorsSrc from '../../demos/guides/LocalButtonColors.vue?raw';
import CardControlColors from '../../demos/guides/CardControlColors.vue';
import CardControlColorsSrc from '../../demos/guides/CardControlColors.vue?raw';
import NestedColorScopes from '../../demos/guides/NestedColorScopes.vue';
import NestedColorScopesSrc from '../../demos/guides/NestedColorScopes.vue?raw';
import InteractionCursors from '../../demos/guides/InteractionCursors.vue';
import InteractionCursorsSrc from '../../demos/guides/InteractionCursors.vue?raw';
</script>

# 定制

从完整预设开始，再覆盖应用所需的偏好。使用[预设预览](./presets)比较实际布局和组件图库。文档工具栏会编辑相同设置；其 **Code** 页签可导出预设导入、插件覆盖项和 CSS 修改。

## 选择预设

```ts
import { M3VuePlugin } from '@chillet/m3-vue';
import '@chillet/m3-vue/style.css';
import { compact } from '@chillet/m3-vue/presets/compact';

app.use(M3VuePlugin, { preset: compact });
```

预设入口会导入主题样式表并提供组件默认值。每个应用样式表只导入一个预设。标准 Material 外观请使用 `@chillet/m3-vue/presets/default` 中的 `defaultPreset`。

| 设置             | default     | compact     |
| ---------------- | ----------- | ----------- |
| 排版             | Material    | Compact     |
| 密度             | 0           | -2          |
| Switch           | medium      | small       |
| 字段             | medium      | small       |
| 字段标签         | floating    | external    |
| Button           | small       | small       |
| IconButton       | small       | extra-small |
| Chip             | extra-small | small       |
| 菜单、树和导航行 | medium      | small       |
| ListItem         | medium      | small       |

compact 使用 small 字段和 body-medium 排版，与常见工具栏布局中的 small 按钮相匹配。未修改的 compact 预设在根字号为 16px 时，两者的高度均为 30px。字段内容上下至少保留 4px 内边距，因此在更低的密度下，字段高度可能仍高于按钮。对话框和面板会继承密度，并缩小内边距和分区间距。进度指示器会根据正文排版和密度缩放几何尺寸；显式设置的尺寸和粗细仍彼此独立。

compact 保留 Slider 和 FAB 现有的默认值，不会改变形状、颜色或交互行为。排版仍决定与文本关联的几何尺寸，密度则调整间距。

compact 将可见字段标签交由父级布局负责。`label` 属性仍可作为无障碍名称的回退值；在 external 模式下，它不会显示为标签或占位符。请参阅[字段布局](./field-layout#标签行为)，了解标签置于上方、字段旁边以及无可见标签的示例。

独立的 `themes/default.css` 和 `themes/compact.css` 文件仍可用于纯 CSS 主题选择，但不会设置 Vue 组件尺寸。预设入口已导入其样式表，因此不要同时再导入另一个主题。设置 `directives: false` 会停用指令注册，同时保留所选预设。

## 覆盖组件默认值

```ts
app.use(M3VuePlugin, {
  preset: compact,
  switchSize: 'medium',
  buttonDefaults: { pressShapeMorph: false },
});
```

这会保留 compact 的按钮尺寸，同时改变按压行为。嵌套默认值按属性合并；`undefined` 表示继承，显式的 `false` 会覆盖继承值。优先级为**组件属性 → 子树默认值 → 应用覆盖项 → 预设 → 组件默认值**。响应式 ref 会继续保持响应性。

定制面板在切换预设时会保留显式组件覆盖项。继承设置会显示预设值；移除覆盖项即可重新跟随所选预设。仅选择排版不会改变组件默认值。重置会恢复默认预设。

| 选项                                       | 适用范围                                                                                 |
| ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `shape`                                    | 共享组件形状                                                                             |
| `rowSize`                                  | CommandPalette 结果、菜单行（包括 Select/Combobox 菜单）、TreeView 和导航抽屉/导航栏条目 |
| `fieldSize`                                | 单行 TextField、NumberField、Select、Combobox、ColorField 和 SliderField                 |
| `chipSize`                                 | 通过 `chipSizeContextKey` 在子树中继承的 Chip 尺寸                                       |
| `fieldLabelBehavior`                       | TextField、Select 和 Combobox 的标签呈现方式（`floating` / `external`）                  |
| `fieldLabelTooltip`                        | 悬停或聚焦时显示外部字段标签（默认 `false`）                                             |
| `buttonDefaults`                           | Button 尺寸和按压形变；ButtonGroup 继承按压形变设置                                      |
| `switchSize`                               | Switch（`small` / `medium`）                                                             |
| `iconButtonSize`                           | IconButton                                                                               |
| `sliderDefaults`                           | Slider 尺寸、外观、滚轮输入和数值指示器                                                  |
| `listItemDefaults`                         | ListItem 尺寸和外观                                                                      |
| `selectDefaults`                           | Select 和 Combobox 的选中标记（`showSelectedIcon`）                                      |
| `appearance`                               | Slider 和 ListItem 的共享外观                                                            |
| `menuColor`                                | Menu、Select 和 Combobox 菜单                                                            |
| `datePickerDefaults`、`timePickerDefaults` | 日期与时间选择器偏好                                                                     |
| `snackbarDefaults`                         | 程序化 [Snackbar](../components/snackbar) 偏好                                           |

在祖先组件的 setup 中调用 `provideM3Defaults`，为子树设置默认值。`M3DefaultsOptions` 与插件共用预设、样式和组件默认值选项，不含语言、Snackbar 和指令配置。预设只为子树提供组件默认值，预设入口导入的 CSS 仍在全局生效。

未指定的字段继承上层配置。使用 ref 或 computed 可响应式更新默认值。

```vue
<script setup lang="ts">
import { ref, computed } from 'vue';
import { provideM3Defaults } from '@chillet/m3-vue';

const compact = ref(true);
provideM3Defaults({
  buttonDefaults: { size: computed(() => (compact.value ? 'small' : undefined)) },
  sliderDefaults: { wheel: false },
});
</script>
```

直接调用 `provide(contextKey, value)` 会替换整个上下文对象。若要保留未指定字段，请使用 `provideM3Defaults`。

### 行尺寸 {#row-sizes}

CommandPalette 结果、Menu、TreeView、NavigationDrawer 和 NavigationRail 共用一套 `size` 尺寸：

| 尺寸             | 单行基准高度 |
| ---------------- | ------------ |
| `extra-small`    | 32px         |
| `small`          | 40px         |
| `medium`（默认） | 48px         |
| `large`          | 56px         |
| `extra-large`    | 64px         |

以上是在密度为 `0`、根字号为 16px 时的参考高度。仅更改行尺寸不会改变文字或图标尺寸；排版和密度仍会影响各自对应的尺寸。多行内容和附加控件可能使行高增加。折叠状态的 NavigationRail 也会为堆叠显示的图标和标签预留空间。

可在插件中设置 `rowSize` 作为应用默认值，也可在某个区域的现有祖先中使用 `provideM3Defaults`：

```ts
import { provideM3Defaults } from '@chillet/m3-vue';

provideM3Defaults({ rowSize: 'extra-small' });
```

`rowSize` 也接受 ref 或 getter。容器的 `size` 会覆盖继承值；`MenuItem`、`TreeItem`、`NavigationDrawerItem`、`NavigationDrawerSection` 或 `NavigationRailItem` 可以单独覆盖自身尺寸。子菜单继承其菜单的尺寸；`MenuSubMenu.size` 可为其触发项和内容设置不同尺寸。省略 `size` 或将其设为 `undefined` 时会继承。

请先选择行尺寸，再使用 `--md-density` 微调垂直留白。自定义面板的 **Components → Row size** 控件与 **Code** 预览使用相同的应用选项。

### 选择外观与密度

`size` 选择组件几何尺寸，也可能决定排版和图标尺寸。`appearance` 选择 Slider 和 ListItem 的 standard 或 expressive 外观。组件专用外观默认值优先于共享外观设置，包括更近子树中的共享设置。

值选择使用 Select/Combobox，命令使用 Menu，一般内容或导航使用 ListItem。按钮强调层级根据操作重要性选择：常规操作使用 text/outlined Button 或 standard IconButton；Dialog 操作使用 text Button。

## 密度

可在应用或特定区域设置密度：

```css
.property-panel {
  --md-density: -2;
}
.property-panel__comfortable-section {
  --md-density: 0;
}
```

每个负向等级最多减少 4dp 垂直留白，正向等级则增加留白。文字尺寸不变。组件会在内容与最小内边距需要剩余空间时停止收缩，因此没有通用的最小高度或数值范围限制。显式尺寸 token 优先级更高。

密度会调整各组件当前所选的尺寸，不会让所有组件达到统一的目标高度。请先选择组件尺寸：菜单行和超小号按钮可能会在不同的密度值下达到各自的内容下限。

排版、组件尺寸和密度可独立于预设进行覆盖。与文本关联的图标以及复选框、单选按钮和开关的几何尺寸会根据其排版角色确定默认比例，因此自定义字号无需针对预设编写 CSS 覆盖。密度随后调整几何尺寸和留白。独立 IconButton 和 FAB 的尺寸仍由尺寸选项决定；显式组件尺寸会覆盖自动计算值。

密度适用于 Button、ButtonGroup、IconButton、Chip、ChipGroup、ColorPicker、复选框、单选按钮和开关、字段、InputOtp、ListItem、TreeView、Tabs、菜单行（包括 Select/Combobox 菜单）、Breadcrumb、Pagination，以及 NavigationDrawer/NavigationRail 条目。密度主要调整垂直留白。TextField、Select 和 Combobox 的水平内边距也会按每级调整 2px，最低为 8px，使字段图标与周围留白协调。菜单行和 ListItem（Item）的左右内边距则按每级调整 2dp，最低为 4dp；默认密度保留各自的默认间距，图标与文字之间的间距不变。CommandPalette 搜索行和结果行、NavigationDrawer 行、展开状态的 NavigationRail 行及 TreeView 行两侧内边距也采用相同的 2dp 步进和 4dp 下限。显式设置的内边距 token 优先。OTP 单元格宽度、TreeView 缩进、导航容器宽度和字体保持不变。默认操作图标和行图标会随每级密度调整 1px，并限制在一定尺寸范围内。折叠状态的 NavigationRail 条目会保留图标交互目标和堆叠标签所需的空间，因此会更早达到密度下限。多行内容可能增高。对话框和面板会继承密度。Snackbar 会将密度重置为 0。日期和时间选择器会继承密度：日历单元格和列表、时间输入及操作会随密度调整，而时间选择器钟面的几何尺寸保持不变。密度不会调整页面间距，也不会随断点自动变化。为触屏选择紧凑布局时，请保留足够大的交互目标。

密度会调整 ChipGroup、InputOtp、Breadcrumb、Pagination 和标准 ButtonGroup 中各项之间的间距，以及 ColorPicker 控件之间的间距。ButtonGroup 使用 `type="connected"` 时，按钮间距保持固定。

## 排版

主题预设提供完整的排版比例。调整某个角色时，应同时设置字号和行高：

```css
:root {
  --md-ref-typeface-plain: 'Inter';
  --md-ref-typeface-brand: 'Inter';
  --md-sys-typescale-body-large-size: 0.875rem;
  --md-sys-typescale-body-large-line-height: 1.25rem;
}
```

请在应用中加载字体。各角色也提供 `font`、`weight` 和 `tracking`；强调角色使用 `--md-sys-typescale-emphasized-*` 前缀。密度与排版互相独立，但内容感知控件会为较大的文字增高。可用 `m3-typo-*` 类为自定义内容应用排版角色。

## 颜色

优先使用主题颜色角色，避免在组件内部写死颜色。例如，分别设置浅色和深色方案中的主色及其前景色：

```css
:root {
  --md-sys-color-primary-light: #365e9d;
  --md-sys-color-on-primary-light: #ffffff;
  --md-sys-color-primary-dark: #aac7ff;
  --md-sys-color-on-primary-dark: #003062;
}
```

### 局部颜色覆盖 {#local-color-overrides}

对于固定配色，可在构建时为每个六位十六进制种子色定义一个 CSS class。Button、Dialog 和普通 DOM 容器都可以使用同一个 class。

在 Vite 应用中，将主题插件与 Vue 插件一同加入配置：

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { m3ColorThemes } from '@chillet/m3-vue/vite';

export default defineConfig({
  plugins: [vue(), m3ColorThemes({ 'warning-theme': '#b3261e', 'teal-theme': '#008578' })],
});
```

在应用入口中、库样式和预设之后导入一次生成的样式表：

```ts
import 'virtual:m3-color-themes.css';
```

```vue
<Button class="warning-theme" variant="filled">Delete file</Button>
```

后代会继承最近主题祖先的颜色。将 class 加到容器上可统一设置其中控件的主题；加到单个控件上则不会影响同级元素。

若要通过 Node 构建脚本生成普通 CSS 文件，可调用同一个生成器，再在应用入口导入生成的文件：

```js
import { writeFile } from 'node:fs/promises';
import { generateColorThemeCss } from '@chillet/m3-vue/theme/css';

const css = generateColorThemeCss({ 'warning-theme': '#b3261e', 'teal-theme': '#008578' });
await writeFile('src/color-themes.css', css);
```

若颜色在运行时才确定，可从 `@chillet/m3-vue/theme` 导入 `createColorTheme(seed)`，它会返回供 `v-bind` 使用的绑定对象。固定 class 和运行时绑定遵循相同的 DOM 继承与 `color-scheme` 规则。

若只需调整某个颜色，可在对应元素上设置公开角色。例如，`--md-sys-color-secondary` 控制 Button 焦点环，`--md-sys-color-on-surface` 提供其禁用颜色。`--md-sys-color-outline` 和 `--md-sys-color-outline-variant` 默认是半透明的 `currentColor`。在容器上设置任一不带后缀的角色可将其颜色传给后代，也可在单个组件上覆盖该角色。使用 `light-dark(...)` 指定不同方案的值。对于没有主题 class 的普通元素，应直接覆盖不带后缀的角色：继承值已在最近的主题根节点计算完成。

#### 单个 Button {#one-button}

将 `warning-theme` 用于 **Delete file**。取消勾选 **Select file** 可查看禁用状态；**Preview** 保留页面主题。

<DemoContainer :src="LocalButtonColorsSrc" :viewport="false">
  <LocalButtonColors />
</DemoContainer>

要更改启用状态的 filled Button 背景和标签颜色，请直接在 Button 上添加 `class="delete-file"`。容器可以为后代提供系统颜色角色，但每个 Button 都会设置自己的 `--md-color-container` 和 `--md-color-on-container`。

```css
.delete-file {
  --md-color-container: var(--md-sys-color-error);
  --md-color-on-container: var(--md-sys-color-on-error);
}
```

在 Button 上使用 `--md-state-layer-color` 可覆盖其状态层颜色。组件专用颜色 token 优先于对应的主题默认值。

#### Card 中的多个控件 {#several-controls-in-a-card}

在 Card 上应用 `teal-theme`。其中的 CheckBox 和 Button 会继承该配色。描边控件默认使用半透明的 `currentColor`。若要为单个 Button 设置确切描边色，可在该 Button 上设置 `--md-button-outlined-outline-color`。

<DemoContainer :src="CardControlColorsSrc" :viewport="false">
  <CardControlColors />
</DemoContainer>

#### 嵌套区域与 Teleport {#nested-regions-and-teleport}

打开 **Discard draft…**，查看嵌套警告主题中的 Dialog。Teleport 组件会从其 **DOM 目标位置**继承颜色；此例中目标就是 `.warning-theme` 容器。若 Teleport 到 `body`，请将主题 class 加到 Dialog 上以保留该配色。原生模态进入浏览器 top layer 时仍保留其 DOM 父级及继承的颜色。

<DemoContainer :src="NestedColorScopesSrc" :viewport="false">
  <NestedColorScopes />
</DemoContainer>

## 组件形状模式 {#component-shape-modes}

在插件或组件上设置 `shape`，选择一种圆角处理方式：

| 形状      | 行为                                                               |
| --------- | ------------------------------------------------------------------ |
| `rounded` | 保留现有的 Material 圆角处理方式；各类表面仍使用其对应的圆角半径。 |
| `square`  | 在支持的地方采用现有的 Material 方角处理方式；这不代表半径为零。   |
| `minimal` | 按角色采用细微圆角：2px、3px、4px 或 6px。                         |
| `sharp`   | 圆角为 0px，包括选中和按压状态。                                   |

`minimal` 使用以下角色半径：

| 半径 | 组件                                                                           |
| ---- | ------------------------------------------------------------------------------ |
| 2px  | CheckBox、菜单/树/列表行、导航条目、日历日期格和 Snackbar                      |
| 3px  | Button、IconButton、ButtonGroup、字段（包括 OTP）、Chip 和 FAB 菜单项          |
| 4px  | Card、Menu、Popover、FAB、FAB 菜单触发器和导航容器                             |
| 6px  | Dialog、BottomSheet、SideSheet、DatePicker、DateRangePicker 和 TimePicker 表面 |

按压形变仍可单独配置。启用时，支持该行为的 `minimal` 控件在按压时使用 2px 圆角；禁用时则保留其角色半径。选中状态的控件也保留其角色半径。若要使用 minimal 圆角但禁用按钮按压形变，可在插件中设置 `{ shape: 'minimal', buttonDefaults: { pressShapeMorph: false } }`。

以上数值以根字号 16px 为前提。形状不会改变尺寸、密度或排版。

```ts
import { M3VuePlugin, provideM3Defaults } from '@chillet/m3-vue';

app.use(M3VuePlugin, { shape: 'minimal' });

// 在现有祖先组件的 setup 中，为一个区域设置覆盖值：
provideM3Defaults({ shape: 'sharp' });
```

`shape` 接受普通值、ref 或 getter。组件未指定 `shape` 时会继承最近的共享默认值；组件专属的上下文偏好和显式属性优先级更高。`Menu`、`MenuSubMenu`、`TreeView`、`NavigationRail`、`Select` 和 `Combobox` 会将自己的形状传给其拥有的后代。`ButtonGroup` 和 `NavigationDrawer` 会通过组件上下文设置其成员的默认值。Card 或 Dialog 的局部形状只会改变其表面；若要改变整个区域，请使用 `provideM3Defaults({ shape })`。

支持形状设置的组件包括 Button、IconButton、ButtonGroup、ListItem、TextField、Select、Combobox、InputOtp、CheckBox、Chip、Card、FloatingActionButton 及其菜单、Menu/MenuItem、TreeView/TreeItem、导航抽屉/导航栏条目、Popover、Dialog、Snackbar、BottomSheet、SideSheet、DatePicker、DateRangePicker 和 TimePicker。Radio 圆形、switch 拨钮、进度指示器、钟面和头像会保留其语义形状。

`rounded` 和 `square` 保留现有的按压与选中行为。`minimal` 不会形变为药丸形；`sharp` 在状态层、颜色及其他交互反馈正常工作的同时保持方角。`Button.pressShapeMorph` 和 `ButtonGroup.pressShapeMorph` 仍可用于禁用按压形变。

显式设置组件圆角 token 会覆盖形状模式；提供这些 token 即表示由你负责该组件的几何形状。下方的语义角色 token 可用于定制 Material 形状模式。

## 主题级形状 token

语义圆角 token 可协调整个组件库的圆角：

```css
:root {
  --md-shape-action: 1.25rem;
  --md-shape-field: 0.75rem;
  --md-shape-field-square: 0.5rem;
  --md-shape-chip: 0.5rem;
  --md-shape-card: 0.75rem;
  --md-shape-popover: 0.75rem;
  --md-shape-overlay: 1.5rem;
}
```

`--md-shape-action` 应使用有限圆角；完全圆角可能导致圆角形变不稳定。方角、按压和选中形状会从该值派生。仅当这些形状需要独立设置时，才配置 `--md-shape-action-square`、`--md-shape-action-pressed` 或 `--md-shape-action-selected`。`--md-shape-compact`、`--md-shape-indicator` 和 `--md-shape-fab` 分别控制紧凑元素、指示器和 FAB。

## 组件样式

每个组件页面的 **Styling** 部分会列出公开 token。可用它们处理局部差异：

```vue
<TextField class="search-field" label="Search" />

<style scoped>
.search-field {
  --md-outlined-text-field-container-shape: 0.5rem;
  inline-size: 100%;
}
</style>
```

可使用 `--md-control-outline-width-*` 统一不同尺寸下 Button 和字段静止边框的宽度。`--md-control-outline-color` 可为字段和描边 Button 设置统一的确切颜色，单个 TextField 可用 `--md-outlined-text-field-outline-color` 覆盖。阴影和浮层共用 token 见[海拔与浮动表面](../utilities/elevation)。以 `--_` 开头的变量属于内部实现细节。

### 作用域样式与组件部件 {#scoped-styles}

当属性和 token 不够用时，使用组件文档中的 **Anatomy**。`data-scope` 标识组件根边界，`data-part` 标识稳定部件。在 scoped CSS 中，深层选择器应以自己的 class 为锚点：

```css
.search-field :deep([data-part='label']) {
  font-weight: 600;
}
```

根布局使用普通 class。避免依赖私有 `.m3-*` class 或组件根 HTML 标签。Vue 的 scoped `button` 选择器可以匹配子组件根节点上的 button。若要让这类类型选择器仅匹配当前 SFC 编写的元素，可在应用构建中启用可选的编译器插件。class 和属性选择器仍遵循 Vue 的常规行为。请参阅 [vue-scope-boundary 的设置和选择器规则](https://github.com/chillet-moe/vue-scope-boundary)。

### 交互光标 {#interaction-cursors}

普通操作使用 `--md-cursor-action`；包含活动链接的组件使用 `--md-cursor-link`。两者默认均为 `pointer`。如需链接保留手形光标、操作使用箭头光标：

```css
:root {
  --md-cursor-action: default;
  --md-cursor-link: pointer;
}
```

这些 token 遵循 DOM 继承。可在容器上设置局部策略；若传送的浮层需要应用该策略，则在文档根节点或目标 host 上设置。禁用状态以及文本、调整大小、抓取等专用光标行为保持不变。

<DemoContainer :src="InteractionCursorsSrc" :viewport="false"><InteractionCursors /></DemoContainer>

## 正文排版

对于渲染后的 Markdown 或其他文章内容，请使用 `.m3-prose`。元素样式规则会在带有 `data-scope` 的嵌入式组件根节点处停止。为自定义组件根节点添加 `data-m3-prose-exclude`，即可设置相同的边界。字体和颜色等继承属性遵循正常的 CSS 层叠规则。组件内部的 `.m3-prose` 容器可以让其中的文章重新应用正文排版样式。

## 字段间距

字段之间的间距由父级布局通过 grid 或 flex gap 负责。共享间距 token、外部标签和浮动标签留白请参阅[字段布局](./field-layout)。

## 在文档中试用设置

点击工具栏中的 **Customize**，试用主题、排版、形状和组件设置。所选预设会反映当前值；自定义修改后，某个分组可能不再选中任何预设。更改仅保存在当前浏览器中，并作用于文档站点。**Code** 页签会显示在应用中应用当前设置所需的主题导入、插件选项和 CSS。可分别复制各文件；CSS 仅包含对已导入主题的覆盖。**Reset all** 会重置面板设置；深色模式和固定预览仍是独立的工具栏偏好。

有关图标缩放和来源校准，请参阅[图标尺寸与自定义来源](../components/icon#icon-sizing)。
