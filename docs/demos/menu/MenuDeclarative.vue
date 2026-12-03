<script setup lang="ts">
import { ref } from 'vue';
import { vDropdown } from '@/directives/Menu';
import { Button } from '@/components/Button';
import type { MenuContentItem } from '@/components/Menu';
import { Menu } from '@/components/Menu';

function createItems(withIcons: boolean): MenuContentItem[] {
  return [
    {
      type: 'group',
      items: [
        {
          label: 'Move',
          leadingIcon: withIcons ? 'open_with' : undefined,
          trailingText: 'M',
        },
        {
          label: 'Rotate',
          leadingIcon: withIcons ? 'rotate_left' : undefined,
          trailingText: 'R',
        },
        {
          label: 'Copy',
          leadingIcon: withIcons ? 'content_copy' : undefined,
          trailingText: 'Ctrl+C',
          supportingText: 'Recommended',
        },
        {
          type: 'submenu',
          label: 'Paste special',
          leadingIcon: withIcons ? 'content_paste' : undefined,
          trailingText: 'Ctrl+Shift+V',
          items: [{ label: 'Plain text' }, { label: 'Keep formatting' }],
        },
        {
          type: 'submenu',
          label: 'More actions',
          leadingIcon: withIcons ? 'more_horiz' : undefined,
          items: [
            {
              label: 'Archive',
            },
            {
              label: 'Favorite',
            },
          ],
        },
      ],
    },
    {
      type: 'gap',
    },
    {
      type: 'group',
      items: [
        {
          type: 'label',
          label: 'Danger zone',
        },
        {
          label: 'Delete',
          leadingIcon: withIcons ? 'delete' : undefined,
          trailingText: 'Del',
        },
      ],
    },
  ];
}

const withIcons = createItems(true);
const withoutIcons = createItems(false);
const iconMenu = ref<InstanceType<typeof Menu>>();
const textMenu = ref<InstanceType<typeof Menu>>();
</script>

<template>
  <div style="padding: 2rem; display: flex; flex-wrap: wrap; gap: 1rem">
    <Button v-dropdown="iconMenu?.menuRef">With leading icons</Button>
    <Menu ref="iconMenu" :items="withIcons" />

    <Button v-dropdown="textMenu?.menuRef">Without leading icons</Button>
    <Menu ref="textMenu" :items="withoutIcons" />
  </div>
</template>
