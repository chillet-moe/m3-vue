export type SidebarGroup = {
  id?: string;
  text: string;
  items: { text: string; link: string }[];
};

const sidebarLabels: Record<string, string> = {
  'Getting Started': '快速开始',
  Installation: '安装',
  'Multiple windows': '多窗口',
  Customization: '样式定制',
  'Preset preview': '预设预览',
  'Interaction Cursors': '交互光标',
  'Field Layout': '字段布局',
  'Appearance and Layout': '外观与布局',
  'Advanced Integration': '进阶集成',
  'Scrollable Content Visual Overflow': '滚动内容的视觉溢出',
  'Vue Scope Boundaries': 'Vue 作用域边界',
  Composables: '组合式函数',
  Localization: '本地化',
  Components: '组件',
  Directives: '指令',
  Functions: '函数',
  Utilities: '工具',
  Elevation: '海拔高度',
  'List Grouping': '列表分组',
  'Icon sizing': '图标尺寸',
  'Material Shape Paths': 'Material 形状路径',
  'State Layer': '状态层',
};

export const sidebar: SidebarGroup[] = [
  {
    text: 'Getting Started',
    items: [{ text: 'Installation', link: '/getting-started' }],
  },
  {
    text: 'Appearance and Layout',
    items: [
      { text: 'Customization', link: '/guides/styling' },
      { text: 'Preset preview', link: '/guides/presets' },
      { text: 'Icon sizing', link: '/guides/icon-sizing' },
      { text: 'Field Layout', link: '/guides/field-layout' },
      { text: 'Interaction Cursors', link: '/guides/interaction-cursors' },
      { text: 'Scrollable Content Visual Overflow', link: '/guides/scrollable-content-visual-overflow' },
    ],
  },
  {
    text: 'Advanced Integration',
    items: [
      { text: 'Localization', link: '/guides/localization' },
      { text: 'Multiple windows', link: '/guides/multiple-windows' },
      { text: 'Vue Scope Boundaries', link: '/guides/vue-scope-isolation' },
      { text: 'Composables', link: '/guides/composables' },
    ],
  },
  {
    id: 'components',
    text: 'Components',
    items: [
      { text: 'Accordion', link: '/components/accordion' },
      { text: 'Badge', link: '/components/badge' },
      { text: 'BottomSheet', link: '/components/bottom-sheet' },
      { text: 'Breadcrumb', link: '/components/breadcrumb' },
      { text: 'Button', link: '/components/button' },
      { text: 'ButtonGroup', link: '/components/button-group' },
      { text: 'Card', link: '/components/card' },
      { text: 'CheckBox', link: '/components/checkbox' },
      { text: 'Chip', link: '/components/chip' },
      { text: 'ChipGroup', link: '/components/chip-group' },
      { text: 'CircularProgressIndicator', link: '/components/circular-progress-indicator' },
      { text: 'ColorField', link: '/components/color-field' },
      { text: 'ColorPicker', link: '/components/color-picker' },
      { text: 'Combobox', link: '/components/combobox' },
      { text: 'CommandPalette', link: '/components/command-palette' },
      { text: 'DatePicker', link: '/components/date-picker' },
      { text: 'DateRangePicker', link: '/components/date-range-picker' },
      { text: 'Dialog', link: '/components/dialog' },
      { text: 'Divider', link: '/components/divider' },
      { text: 'FloatingActionButton', link: '/components/floating-action-button' },
      { text: 'FloatingActionButtonMenu', link: '/components/floating-action-button-menu' },
      { text: 'Icon', link: '/components/icon' },
      { text: 'IconButton', link: '/components/icon-button' },
      { text: 'InputOtp', link: '/components/input-otp' },
      { text: 'LinearProgressIndicator', link: '/components/linear-progress-indicator' },
      { text: 'ListItem', link: '/components/item' },
      { text: 'LoadingIndicator', link: '/components/loading-indicator' },
      { text: 'Menu', link: '/components/menu' },
      { text: 'NavigationDrawer', link: '/components/navigation-drawer' },
      { text: 'NavigationRail', link: '/components/navigation-rail' },
      { text: 'NumberField', link: '/components/number-field' },
      { text: 'OverlayHost', link: '/components/overlay-host' },
      { text: 'Pagination', link: '/components/pagination' },
      { text: 'Popover', link: '/components/popover' },
      { text: 'Radio', link: '/components/radio' },
      { text: 'Select', link: '/components/select' },
      { text: 'SideSheet', link: '/components/side-sheet' },
      { text: 'Skeleton', link: '/components/skeleton' },
      { text: 'Slider', link: '/components/slider' },
      { text: 'SliderField', link: '/components/slider-field' },
      { text: 'Snackbar', link: '/components/snackbar' },
      { text: 'Switch', link: '/components/switch' },
      { text: 'Tabs', link: '/components/tabs' },
      { text: 'TextField', link: '/components/text-field' },
      { text: 'TimePicker', link: '/components/time-picker' },
      { text: 'Tooltip', link: '/components/tooltip' },
      { text: 'TreeView', link: '/components/tree-view' },
    ],
  },
  {
    text: 'Directives',
    items: [
      { text: 'v-tooltip', link: '/directives/tooltip' },
      { text: 'v-dropdown', link: '/directives/dropdown' },
    ],
  },
  {
    text: 'Functions',
    items: [
      { text: 'showDialog', link: '/functions/show-dialog' },
      { text: 'showSnackbar', link: '/functions/show-snackbar' },
      { text: 'showSnackbarStatus', link: '/functions/show-snackbar-status' },
    ],
  },
  {
    text: 'Utilities',
    items: [
      { text: 'Elevation', link: '/utilities/elevation' },
      { text: 'List Grouping', link: '/utilities/list-grouping' },
      { text: 'Material Shape Paths', link: '/utilities/material-shape-paths' },
      { text: 'State Layer', link: '/utilities/state-layer' },
    ],
  },
];

export const chineseSidebar = sidebar.map((group) => ({
  ...group,
  text: sidebarLabels[group.text] ?? group.text,
  items: group.items.map(({ text, link }) => ({
    text: sidebarLabels[text] ?? text,
    link: '/zh-Hans' + link,
  })),
}));
