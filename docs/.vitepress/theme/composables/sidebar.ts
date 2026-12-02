import { useData, useRoute } from 'vitepress';
import { computed } from 'vue';

import type { SidebarGroup } from '../../sidebar';
import { normalizePath } from '../utils';

export function useSidebar() {
  const { theme } = useData<{ sidebar: SidebarGroup[] }>();
  const route = useRoute();

  const currentPath = computed(() => normalizePath(route.path));

  const groups = computed(() => theme.value.sidebar);
  const flatItems = computed(() => groups.value.flatMap((group) => group.items));

  const currentIndex = computed(() => {
    return flatItems.value.findIndex((item) => item.link === currentPath.value);
  });

  const prevItem = computed(() => flatItems.value[currentIndex.value - 1]);
  const nextItem = computed(() => (currentIndex.value < 0 ? undefined : flatItems.value[currentIndex.value + 1]));

  return { currentPath, groups, prevItem, nextItem };
}
