import { defineConfig } from 'vitepress';
import { createScopeBoundaryVueOptions } from '@chillet/vue-scope-boundary/vite';
import { fileURLToPath } from 'url';
import { Features } from 'lightningcss';
import { sidebar, chineseSidebar } from './sidebar.ts';
import { componentMetaPlugin } from './plugins/component-meta.ts';
import { componentAnatomyPlugin } from './plugins/component-anatomy.ts';
import { sourceApiMetaPlugin } from './plugins/source-api-meta.ts';
import { m3ColorThemes } from '../../src/vite.ts';
import { layerPreludePlugin } from './plugins/layer-prelude.ts';
import { docsThemeLayers, themeLayersPlugin } from './plugins/theme-layers.ts';

const [vitepressDefaults, docsTheme] = docsThemeLayers;
// Keep VitePress's defaults below the library styles and preserve the order from theme.css.
const docsLayerOrder = ['reset', vitepressDefaults, 'base', 'tokens', 'components', docsTheme];

// Resolve fresh plugin instances for each VitePress invocation.
export default () =>
  defineConfig({
    lang: 'en-US',
    title: 'M3 Vue',
    description: 'Material Design 3 components for Vue',
    locales: {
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
    },
    appearance: true,
    markdown: {
      // Keyboard scrolling belongs to the DocsTable scrollport.
      tableTabIndex: false,
      config(md) {
        md.renderer.rules.table_open = (tokens, index, options, _env, renderer) =>
          '<DocsTable class="docs-markdown-table">' + renderer.renderToken(tokens, index, options);
        md.renderer.rules.table_close = () => '</table></DocsTable>\n';
      },
    },
    vue: createScopeBoundaryVueOptions(),

    // 构建输出目录（默认就是 .vitepress/dist）
    // 保持默认即可

    vite: {
      resolve: {
        alias: [
          { find: /^@chillet\/m3-vue$/, replacement: fileURLToPath(new URL('../../src/index.ts', import.meta.url)) },
          {
            find: '@chillet/m3-vue/theme',
            replacement: fileURLToPath(new URL('../../src/theme/colors.ts', import.meta.url)),
          },
          { find: '@', replacement: fileURLToPath(new URL('../../src', import.meta.url)) },
          // Keep VitePress search behavior while using the library's themed trigger.
          {
            find: /^.*\/VPNavBarSearchButton\.vue$/,
            replacement: fileURLToPath(new URL('./theme/components/SearchButton.vue', import.meta.url)),
          },
        ],
      },
      plugins: [
        m3ColorThemes({ 'warning-theme': '#b3261e', 'teal-theme': '#008578' }),
        layerPreludePlugin({ layers: docsLayerOrder }),
        themeLayersPlugin(),
        componentMetaPlugin({
          tsconfigPath: 'tsconfig.docs.json',
          components: ['src/components/**/*.vue'],
        }),
        componentAnatomyPlugin({
          components: 'src/components/**/*.vue',
        }),
        sourceApiMetaPlugin({
          tsconfigPath: 'tsconfig.docs.json',
        }),
      ],
      build: { cssMinify: 'lightningcss' },
      css: {
        // Keep inherited color tokens responsive to a descendant's color-scheme.
        lightningcss: { exclude: Features.LightDark },
      },
    },

    themeConfig: {
      logo: '/logo.svg',
      search: {
        provider: 'local',
        options: {
          locales: {
            'zh-Hans': {
              translations: {
                button: { buttonText: '搜索', buttonAriaLabel: '搜索' },
                modal: {
                  noResultsText: '没有找到结果',
                  resetButtonTitle: '清除搜索',
                  footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
                },
              },
            },
          },
        },
      },
      nav: [{ text: 'Docs', link: '/getting-started' }],
      sidebar,
      socialLinks: [{ icon: 'github', link: 'https://github.com/chillet-moe/m3-vue' }],
    },
  });
