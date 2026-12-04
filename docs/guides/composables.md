# Composables

Import these functions from `@chillet/m3-vue` in component setup when you need the library's behavior with your own markup.

| Task                                                        | Composable and usage                                                                                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build a tab list with keyboard navigation and linked panels | [`useTabs`](../components/tabs#headless-tabs)                                                                                                           |
| Coordinate accordion triggers and panels                    | [`useAccordion`](../components/accordion)                                                                                                               |
| Navigate and select nodes in a tree                         | [`useTree`](../components/tree-view#headless-tree)                                                                                                      |
| Open menus and manage keyboard navigation and selection     | [`useMenu`](../components/menu#usemenu)                                                                                                                 |
| Manage a listbox model, filtering and navigation            | [`useSelect`](../components/select#useselect)                                                                                                           |
| Synchronize a native popover with Vue state                 | [`usePopover`](../components/popover#native-popover)                                                                                                    |
| Synchronize a native modal dialog with Vue state            | [`useNativeDialog`](../components/dialog#custom-native-dialog)                                                                                          |
| Show non-interactive tooltips across many triggers          | [`useDelegatedTooltip`](../components/tooltip#delegated-tooltips)                                                                                       |
| Style a custom control while pressed                        | [`usePressShapeMorph` and `usePressedState`](../components/button#custom-press)                                                                         |
| Animate a changing number                                   | `const { displayedValue } = useAnimatedNumber(target)`, where `target` is a numeric ref or getter. Render `displayedValue` as it approaches the target. |
