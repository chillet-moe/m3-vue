<script setup lang="ts">
import { withBase } from 'vitepress';
import { NavigationDrawer, NavigationDrawerItem } from '@/index';
import { useLocaleNavigation } from '../composables/nav';
import { useSidebar } from '../composables/sidebar';

const emit = defineEmits<{ navigate: [] }>();
const { groups, currentPath } = useSidebar();
const { isChinese } = useLocaleNavigation();
</script>

<template>
  <NavigationDrawer class="docs-sidebar-nav" size="small" :aria-label="isChinese ? '侧边栏' : 'Sidebar'">
    <section v-for="group in groups" :key="group.id" class="docs-sidebar-group">
      <h2 class="docs-sidebar-title m3-typo-label-large">{{ group.text }}</h2>
      <NavigationDrawerItem
        v-for="item in group.items"
        :key="item.link"
        :href="withBase(item.link)"
        :label="item.text"
        :selected="currentPath === item.link"
        @click="emit('navigate')"
      />
    </section>
  </NavigationDrawer>
</template>

<style scoped>
.docs-sidebar-nav {
  --md-navigation-drawer-container-width: 100%;
  --md-navigation-drawer-padding-inline: var(--docs-nav-inset);
  --md-navigation-drawer-content-gap: 2rem;
  --md-navigation-drawer-item-inactive-label-color: var(--md-sys-color-on-surface-variant);
  --md-navigation-drawer-item-active-label-color: var(--md-sys-color-on-surface);
  --md-navigation-drawer-item-active-indicator-color: var(--md-sys-color-surface-container-highest);
  --md-navigation-drawer-item-active-state-layer-color: var(--md-sys-color-on-surface);
  --md-color-container: transparent;
}
.docs-sidebar-group {
  display: grid;
  gap: 0.125rem;
}
.docs-sidebar-title {
  margin: 0 1rem 0.125rem;
  font-weight: 550;
  color: var(--md-sys-color-on-surface);
}
</style>
