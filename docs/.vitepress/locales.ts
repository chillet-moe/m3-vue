import { chineseSidebar } from './sidebar.ts';

export const locales = {
  root: { label: 'English', lang: 'en-US' },
  'zh-Hans': {
    label: '简体中文',
    lang: 'zh-Hans',
    description: '适用于 Vue 的 Material Design 3 组件',
    themeConfig: {
      langMenuLabel: '切换语言',
      nav: [{ text: '文档', link: '/zh-Hans/getting-started' }],
      sidebar: chineseSidebar,
      outline: { label: '本页目录' },
    },
  },
};
