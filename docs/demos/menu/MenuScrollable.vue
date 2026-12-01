<script setup lang="ts">
import { ref } from 'vue';
import { Button, Menu, MenuContainer, MenuItem, vDropdown, type MenuModelValue } from '@/index';

const menu = ref<InstanceType<typeof Menu>>();
const page = ref<MenuModelValue>(1);
</script>

<template>
  <Button v-dropdown="menu?.menuRef">Page {{ page }}</Button>
  <Menu ref="menu" v-model="page" aria-label="Choose a page">
    <MenuContainer scrollable class="page-list">
      <MenuItem v-for="number in 24" :key="number" :value="number">Page {{ number }}</MenuItem>
    </MenuContainer>
  </Menu>
</template>

<style scoped>
.page-list {
  max-block-size: min(16rem, 50dvb);
}
</style>
