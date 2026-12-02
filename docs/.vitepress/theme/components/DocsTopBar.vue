<script setup lang="ts">
import { withBase } from 'vitepress';
import { VPNavBarSearch } from 'vitepress/theme';

import { Button, IconButton } from '@/index';
import SiteHeaderActions from './SiteHeaderActions.vue';
import { useLocaleNavigation, useNav, useSiteInfo } from '../composables/nav';
import { useStickyPreviewPreference } from '../composables/preferences';
import { useSidebar } from '../composables/sidebar';
import { normalizePath } from '../utils';

defineProps<{ documentPage: boolean }>();
const emit = defineEmits<{ openSidebar: [] }>();
const { siteTitle, siteLogo } = useSiteInfo();
const { navItems } = useNav();
const { isChinese, homeLink } = useLocaleNavigation();
const { currentPath } = useSidebar();
const stickyPreviewEnabled = useStickyPreviewPreference();

function isActiveLink(path: string) {
  return normalizePath(path) === currentPath.value;
}

function toggleStickyPreview() {
  stickyPreviewEnabled.value = !stickyPreviewEnabled.value;
}
</script>

<template>
  <header class="docs-topbar">
    <div class="docs-topbar-inner">
      <div class="docs-topbar-leading">
        <IconButton
          v-if="documentPage"
          class="docs-menu-toggle"
          variant="standard"
          size="small"
          width="default"
          icon="menu"
          :aria-label="isChinese ? '切换侧边栏' : 'Toggle sidebar'"
          aria-haspopup="dialog"
          @click="emit('openSidebar')"
        />
        <Button class="site-brand" size="small" :href="withBase(homeLink)" :aria-label="siteTitle">
          <template v-if="siteLogo" #leading>
            <span class="site-logo" :style="{ maskImage: `url(${siteLogo})` }" aria-hidden="true" />
          </template>
          <span class="site-title m3-typo-title-medium">{{ siteTitle }}</span>
        </Button>
        <VPNavBarSearch class="docs-search" />
      </div>

      <nav v-if="navItems.length" class="docs-nav" :aria-label="isChinese ? '主导航' : 'Primary'">
        <Button
          v-for="item in navItems"
          :key="item.link"
          class="docs-nav-link"
          :variant="isActiveLink(item.link) ? 'tonal' : 'text'"
          size="small"
          :press-shape-morph="false"
          :href="withBase(item.link)"
          :aria-current="isActiveLink(item.link) ? 'page' : undefined"
        >
          {{ item.text }}
        </Button>
      </nav>

      <SiteHeaderActions>
        <IconButton
          v-if="documentPage"
          variant="standard"
          size="small"
          width="default"
          class="docs-sticky-toggle"
          icon="push_pin"
          :aria-label="
            stickyPreviewEnabled
              ? isChinese
                ? '关闭预览置顶'
                : 'Disable sticky preview'
              : isChinese
                ? '开启预览置顶'
                : 'Enable sticky preview'
          "
          :aria-pressed="stickyPreviewEnabled"
          @click="toggleStickyPreview"
        />
      </SiteHeaderActions>
    </div>
  </header>
</template>

<style scoped>
.docs-topbar {
  position: sticky;
  inset-block-start: 0;
  z-index: 20;
  background: var(--md-sys-color-surface);
  border-block-end: 1px solid var(--md-sys-color-outline-variant);
}

.docs-topbar-inner {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 0.75rem;
  align-items: center;
  min-block-size: calc(var(--docs-header-height) - 1px);
  padding-inline: var(--docs-gutter);
}

.docs-topbar-leading {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-inline-size: 0;
}

.site-brand {
  white-space: nowrap;
}

.site-logo {
  inline-size: 1.25rem;
  block-size: 1.25rem;
  background: currentColor;
  mask: center / contain no-repeat;
}

.docs-menu-toggle {
  display: none;
}

.docs-nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
}

.docs-sticky-toggle[aria-pressed='true'] {
  color: var(--md-sys-color-primary);
  background: --translucent(var(--md-sys-color-primary), 0.12);
}

.docs-search {
  padding: 0;
  flex-grow: 0;
}

@media (max-width: 64rem) {
  .docs-nav {
    display: none;
  }

  .docs-topbar-inner {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .docs-menu-toggle {
    display: inline-flex;
  }
}
@media (max-width: 36rem) {
  .docs-topbar-inner,
  .docs-topbar-leading {
    gap: 0.125rem;
  }
  .docs-topbar-inner {
    padding-inline: 0.375rem;
  }
}
@media (max-width: 23rem) {
  .docs-menu-toggle ~ .site-brand .site-title {
    display: none;
  }
}
</style>
