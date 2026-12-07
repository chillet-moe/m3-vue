- 添加新组件时参照 engineering/add-component.instructions.md 中的步骤进行。
- 如果可以，倾向于复用组件库中已有的组件，或者在其基础上进行定制，而不是从头开始开发新组件。
- `Button` 和 `IconButton` 的视觉层级应由操作重要性决定。`filled` 仅可用于当前表面或操作组中唯一的主要、最终操作，但主要、最终操作并不因此必须使用 `filled`；层级未知时，`Button` 使用默认的 `text` 或显式 `outlined`，`IconButton` 使用默认的 `standard`。工具栏、列表行和卡片中的 `IconButton` 不使用 `filled`。`Dialog` 和 `showDialog` 的所有底部操作均使用 `text`，包括主要、确认、最终和破坏性操作；不要使用 `filled`、`tonal` 或 `outlined` 强调 Dialog 的主要操作，操作层级通过文案、排列顺序和位置表达。
- 效果倾向于使用纯 css 实现。
- 我是这个库的唯一使用者，所以适度的 API 变更修改是可以接受的。
- 非简单的组件、Composable、provide/inject、公开 API 或状态职责边界变更必须使用 `$vue-architecture-boundaries` skill。项目是 Vue 组件库，不要套用应用项目的 Pinia/路由规范，也不要把 Composable 视为高于组件的抽象层级。
- scoped style、模板样式 class、组件布局或跨组件样式边界修改必须同时使用 `$vue-scoped-css` skill。
- 是否添加测试按风险决定：新增组件、复杂交互、可访问性行为、状态机、事件/键盘处理、表单值同步、bug 修复需要优先补测试；仅修改默认值、文案、文档、简单样式 token 或纯视觉微调时，通常不需要为了覆盖率额外新增测试。
- 项目使用 pnpm 管理依赖，并分别使用 Vite、Vitest、Oxfmt、Oxlint 进行构建、测试、格式化和 lint。请参阅 [工具链文档](engineering/toolchain.md)。
- 本仓库没有普通 Vite 应用入口。启动 VitePress 文档站使用 `pnpm run docs:dev`；browser tests 和 benchmarks 使用各自已有的运行脚本。
- 整理公开文档、预览和 API 参考时遵循[文档编写约定](engineering/documentation.md)。
- 文档站内容翻译工作使用 `gpt-6-luna` 模型的 subagent 执行，主 Agent 负责确定翻译范围、集成、审核和验证。文档站页面应在所有受支持的语言中一一对应。新增或修改任一语言的页面时，同步维护其他受支持语言的对应页面。发现缺少对应页面时，应补齐。
- 修改圆角滚动表面时，按[滚动布局与验证](engineering/scrollable-surfaces.md)检查滚动区域、视觉溢出和原生滚动条裁剪；新的圆角滚动表面沿用其中的浏览器用例。
- 修改 Slider 的动画、value indicator 或性能相关逻辑时，先阅读 [Slider 性能说明](engineering/slider-performance.md)，避免重新引入每帧布局或破坏 popover 层级。
- 通用 Token：

  组件约定使用以下 CSS 变量（Token）：
  - `--md-color-container`: 容器的颜色
  - `--md-color-on-container`: 容器上内容的颜色
  - `--md-state-layer-color`: State layer（水波纹）颜色
  - `--md-cursor-action` 用于普通操作，`--md-cursor-link` 用于有效链接。交互区域和验证方式见[组件开发指南](engineering/add-component.instructions.md)。

  定制组件时优先覆盖相应的通用 Token。颜色 Token 让嵌套组件共享语义色。
