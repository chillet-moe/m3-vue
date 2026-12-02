<script setup lang="ts">
import { useData } from 'vitepress';
import { IconButton } from '@/index';
import { customizationPanelId } from '../customization/state';
import { en } from '../customization/en';
import { zh } from '../customization/zh';

defineProps<{ icon: string }>();
const { lang } = useData();
</script>

<template>
  <IconButton
    :icon="icon"
    size="small"
    :aria-label="(lang === 'zh-Hans' ? zh : en).customize"
    aria-haspopup="dialog"
    :aria-controls="customizationPanelId"
    :popovertarget="customizationPanelId"
  />
</template>
