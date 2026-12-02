<script setup lang="ts">
import { withBase } from 'vitepress';
import { computed } from 'vue';

import { Button, ListItem } from '@/index';
import HomePreview from './HomePreview.vue';
import { useHero, useLocaleNavigation, useNav, useSiteInfo } from '../composables/nav';
import { useSidebar } from '../composables/sidebar';
import { mapHeroActionVariant } from '../utils';

const { socialLinks } = useNav();
const { siteTitle } = useSiteInfo();
const { hero } = useHero();
const { isChinese, homeLink, localizePath } = useLocaleNavigation();

const guideLinks = computed(() => [
  {
    icon: 'rocket_launch',
    title: isChinese.value ? '快速开始' : 'Getting started',
    description: isChinese.value ? '安装组件库并注册 Vue 插件。' : 'Install the package and register the Vue plugin.',
    link: localizePath('/getting-started'),
  },
  {
    icon: 'widgets',
    title: isChinese.value ? '组件' : 'Components',
    description: isChinese.value
      ? '查看组件 API、示例和样式令牌。'
      : 'Browse component APIs, examples, and styling tokens.',
    link: homeLink.value + '#components',
  },
  {
    icon: 'palette',
    title: isChinese.value ? '样式定制' : 'Styling',
    description: isChinese.value
      ? '定制颜色、形状、排版和海拔高度。'
      : 'Customize color, shape, typography, and elevation.',
    link: localizePath('/guides/styling'),
  },
  {
    icon: 'menu_book',
    title: isChinese.value ? '指南' : 'Guides',
    description: isChinese.value
      ? '了解组合式函数、使用模式和集成方式。'
      : 'Read about composables, patterns, and integration details.',
    link: localizePath('/guides/composables'),
  },
]);

const { groups } = useSidebar();
const components = computed(() => groups.value.find((group) => group.id === 'components')!);

function resolveLink(path: string) {
  return withBase(path);
}
</script>

<template>
  <main class="home-main vp-raw">
    <section v-if="hero" class="home-hero" aria-labelledby="home-hero-title">
      <div class="home-hero-copy">
        <h1 id="home-hero-title" class="m3-typo-display-large">{{ hero.text }}</h1>
        <p class="home-hero-tagline m3-typo-body-large">{{ hero.tagline }}</p>

        <div class="home-hero-actions">
          <Button
            v-for="action in hero.actions ?? []"
            :key="action.link"
            :variant="mapHeroActionVariant(action.theme)"
            size="medium"
            :href="resolveLink(action.link)"
          >
            {{ action.text }}
          </Button>
        </div>
        <code class="home-install-command">pnpm add @chillet/m3-vue</code>
      </div>
      <HomePreview />
    </section>

    <section v-if="hero" class="home-section" aria-labelledby="home-docs-title">
      <div class="home-section-heading">
        <h2 id="home-docs-title" class="m3-typo-headline-large">{{ isChinese ? '文档' : 'Documentation' }}</h2>
      </div>

      <div class="home-guide-grid">
        <ListItem
          v-for="guide in guideLinks"
          :key="guide.title"
          :href="resolveLink(guide.link)"
          :title="guide.title"
          :description="guide.description"
          :leading-icon="guide.icon"
          trailing-icon="arrow_forward"
        />
      </div>
    </section>

    <section v-if="hero" class="home-section" aria-labelledby="components">
      <div class="home-section-heading">
        <h2 id="components" class="m3-typo-headline-large">{{ components.text }}</h2>
      </div>

      <div class="home-component-grid">
        <ListItem
          v-for="component in components.items"
          :key="component.link"
          :href="resolveLink(component.link)"
          :title="component.text"
        />
      </div>
    </section>

    <div class="home-content">
      <slot />
    </div>

    <footer class="home-footer">
      <span class="m3-typo-body-small">{{ siteTitle }} {{ isChinese ? '文档' : 'documentation' }}</span>
      <Button
        v-if="socialLinks[0]"
        variant="text"
        size="small"
        :href="socialLinks[0].link"
        target="_blank"
        rel="noreferrer"
      >
        GitHub
      </Button>
    </footer>
  </main>
</template>

<style scoped>
.home-main {
  display: grid;
  max-inline-size: 76rem;
  margin-inline: auto;
  gap: 3.5rem;
  padding: 3rem var(--docs-gutter) 2rem;
}

.home-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) min(57%, 40.5rem);
  align-items: start;
  gap: clamp(3rem, 8vw, 8rem);
  padding-block: 2rem;
}

.home-hero-copy {
  display: grid;
  justify-items: start;
  gap: 1.25rem;
}

.home-hero-copy h1,
.home-hero-tagline,
.home-section-heading h2 {
  margin: 0;
}

.home-hero-copy h1 {
  text-wrap: balance;
}

.home-hero-tagline {
  max-inline-size: 34rem;
  color: var(--md-sys-color-on-surface-variant);
}

.home-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
}

.home-install-command {
  font: 0.875rem/1.5 var(--vp-font-family-mono);
  color: var(--md-sys-color-on-surface-variant);
}

.home-section {
  display: grid;
  gap: 1.5rem;
}

.home-guide-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}

.home-component-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}

.home-content:empty {
  display: none;
}

.home-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding-block: 1.5rem 0.5rem;
  border-block-start: 1px solid var(--md-sys-color-outline-variant);
  color: var(--md-sys-color-on-surface-variant);
}

@media (max-width: 48rem) {
  .home-main {
    gap: 3.5rem;
    padding-block-start: 3rem;
  }

  .home-hero {
    grid-template-columns: 1fr;
    gap: 2rem;
    padding-block: 1rem;
  }

  .home-guide-grid {
    grid-template-columns: 1fr;
  }

  .home-component-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 32rem) {
  .home-component-grid {
    grid-template-columns: 1fr;
  }
}
</style>
