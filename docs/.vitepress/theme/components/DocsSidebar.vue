<script setup lang="ts">
import { withBase } from 'vitepress';

import { Button } from '@/index';
import { useLocaleNavigation, useSiteInfo } from '../composables/nav';
import { useSidebar, useSidebarControl } from '../composables/sidebar';

const { isOpen, close } = useSidebarControl();
const { groups, currentPath } = useSidebar();
const { siteLogo, siteTitle } = useSiteInfo();
const { isChinese, homeLink } = useLocaleNavigation();
</script>

<template>
  <aside class="docs-sidebar" :data-open="isOpen ? 'true' : 'false'">
    <div class="docs-sidebar-surface">
      <div class="docs-sidebar-brand">
        <a class="docs-brand" :href="withBase(homeLink)" @click="close()">
          <img v-if="siteLogo" class="docs-brand-logo" :src="siteLogo" alt="" />
          <span class="docs-brand-text">{{ siteTitle }}</span>
        </a>
      </div>

      <nav class="docs-sidebar-nav" :aria-label="isChinese ? '侧边栏' : 'Sidebar'">
        <section v-for="group in groups" :key="group.text" class="docs-sidebar-group">
          <h2 class="docs-sidebar-title">{{ group.text }}</h2>
          <div class="docs-sidebar-links">
            <Button
              v-for="item in group.items"
              :key="item.link"
              class="docs-sidebar-link"
              variant="text"
              size="small"
              :href="withBase(item.link)"
              :aria-current="item.link === currentPath ? 'page' : undefined"
              @click="close()"
            >
              {{ item.text }}
            </Button>
          </div>
        </section>
      </nav>
    </div>
  </aside>
</template>

<style scoped>
.docs-sidebar {
  position: sticky;
  inset-block-start: 0;
  block-size: 100vh;
  min-inline-size: 0;
}

.docs-sidebar-surface {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  block-size: 100%;
  border-radius: 0;
  overflow: clip;
}

.docs-sidebar-brand {
  padding-inline: 1rem;
  min-block-size: 4.75rem;
}

.docs-sidebar-brand {
  padding-block: 1.125rem 0.75rem;
}

.docs-brand {
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
  gap: 0.625rem;
  inline-size: 100%;
  block-size: 100%;
}

.docs-brand-logo {
  inline-size: 1.5rem;
  block-size: 1.5rem;
}

.docs-brand-text {
  font-size: 1rem;
  font-weight: 500;
}

.docs-sidebar-nav {
  min-block-size: 0;
  overflow: auto;
  padding: 1rem;
}

.docs-sidebar-group {
  display: grid;
  gap: 0.5rem;
}

.docs-sidebar-group + .docs-sidebar-group {
  margin-block-start: 1.5rem;
}

.docs-sidebar-title {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 0.8125rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  line-height: 1.25;
  margin-inline-start: 0.5rem;
  margin-block-end: 0.25rem;
}

.docs-sidebar-links {
  display: grid;
  gap: 0.125rem;
}

.docs-sidebar-link {
  text-align: start;
  justify-content: flex-start;
  color: var(--md-sys-color-on-surface);
}

.docs-sidebar-link[aria-current='page'] {
  background: --translucent(var(--md-sys-color-primary), 0.12);
}

@media (max-width: 64rem) {
  .docs-sidebar {
    position: fixed;
    inset-block: 0;
    inset-inline-start: 0;
    z-index: 35;
    inline-size: min(88vw, 20rem);
    transform: translateX(-100%);
    transition: transform 180ms ease;
  }

  .docs-sidebar[data-open='true'] {
    transform: translateX(0);
  }

  .docs-sidebar-surface {
    background: var(--vp-c-bg);
  }
}
</style>
