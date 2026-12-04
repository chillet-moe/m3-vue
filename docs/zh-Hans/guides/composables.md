# 组合式函数

需要使用自定义标记时，可在组件的 setup 中从 `@chillet/m3-vue` 导入这些函数，以使用库提供的行为。

| 任务                                   | Composable 与用法                                                                                                                         |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 构建支持键盘导航和关联面板的标签页列表 | [`useTabs`](../components/tabs#headless-tabs)                                                                                             |
| 协调折叠项触发器和面板                 | [`useAccordion`](../components/accordion)                                                                                                 |
| 在树中导航并选择节点                   | [`useTree`](../components/tree-view#headless-tree)                                                                                        |
| 打开菜单并管理键盘导航和选择           | [`useMenu`](../components/menu#usemenu)                                                                                                   |
| 管理列表框模型、过滤和导航             | [`useSelect`](../components/select#useselect)                                                                                             |
| 将原生 Popover 与 Vue 状态同步         | [`usePopover`](../components/popover#native-popover)                                                                                      |
| 将原生模态对话框与 Vue 状态同步        | [`useNativeDialog`](../components/dialog#custom-native-dialog)                                                                            |
| 为多个触发器显示非交互式工具提示       | [`useDelegatedTooltip`](../components/tooltip#delegated-tooltips)                                                                         |
| 设置自定义控件的按压样式               | [`usePressShapeMorph` 和 `usePressedState`](../components/button#custom-press)                                                            |
| 为变化的数值添加动画                   | `const { displayedValue } = useAnimatedNumber(target)`，其中 `target` 是数值 ref 或 getter。渲染 `displayedValue`，其值会逐步接近目标值。 |
