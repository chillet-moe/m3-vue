<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core';
import { Content, useData, useRoute } from 'vitepress';
import { computed, ref, watch } from 'vue';
import { OverlayHost, SideSheet } from '@/index';
import { createOverlayHost, provideOverlayHost } from '@/internal/overlayHost/overlayHost';
import { provideDocsCustomization } from '../customization/state';
import CustomizationControls from '../components/CustomizationControls.vue';
import DocsContent from './components/DocsContent.vue';
import DocsSidebar from './components/DocsSidebar.vue';
import DocsTopBar from './components/DocsTopBar.vue';
import HomeLayout from './components/HomeLayout.vue';
import NotFoundView from './components/NotFoundView.vue';

const overlayHost = provideOverlayHost(createOverlayHost());
provideDocsCustomization();

const { frontmatter, page, lang } = useData();
const route = useRoute();
const isHome = computed(() => frontmatter.value.layout === 'home' || page.value.isNotFound);
const narrow = useMediaQuery('(max-width: 64rem)', { ssrWidth: 1280 });
const sidebarOpen = ref(false);
watch([() => route.path, narrow], () => {
  sidebarOpen.value = false;
});
</script>

<template>
  <div
    v-if="frontmatter.layout !== false"
    class="docs-app"
    :class="[frontmatter.pageClass, { 'docs-layout-home': isHome }]"
  >
    <OverlayHost :host="overlayHost" />
    <CustomizationControls />
    <DocsTopBar :document-page="!isHome" @open-sidebar="sidebarOpen = true" />
    <HomeLayout v-if="isHome">
      <NotFoundView v-if="page.isNotFound" />
      <Content v-else />
    </HomeLayout>
    <div v-else class="docs-layout">
      <SideSheet
        v-if="narrow"
        v-model:open="sidebarOpen"
        side="start"
        width="min(88vw, 20rem)"
        :aria-label="lang === 'zh-Hans' ? '侧边栏' : 'Sidebar'"
      >
        <DocsSidebar @navigate="sidebarOpen = false" />
      </SideSheet>
      <aside v-else class="docs-sidebar"><DocsSidebar /></aside>
      <DocsContent />
    </div>
  </div>
  <template v-else>
    <OverlayHost :host="overlayHost" />
    <Content />
  </template>
</template>

<style scoped>
.docs-app {
  --docs-gutter: clamp(1rem, 3vw, 2.5rem);
  --docs-header-height: 4rem;
  --docs-nav-inset: 0.75rem;
  min-block-size: 100dvb;
  background: var(--md-sys-color-surface-container-low);
  color: var(--md-sys-color-on-surface);
}
.docs-layout {
  --docs-layout-gap: 1rem;
  --docs-nav-top: calc(var(--docs-header-height) + var(--docs-layout-gap));
  display: grid;
  grid-template-columns: 17rem minmax(0, 1fr);
  gap: var(--docs-layout-gap);
  padding-block-start: var(--docs-layout-gap);
}
.docs-sidebar {
  position: sticky;
  inset-block-start: var(--docs-nav-top);
  align-self: start;
  max-block-size: calc(100dvb - var(--docs-nav-top));
  overflow: auto;
}
@media (max-width: 64rem) {
  .docs-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .docs-sidebar {
    display: none;
  }
}
</style>
