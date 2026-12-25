---
title: Chip
---

<script setup lang="ts">
import { ref } from 'vue';
import { Chip } from '@/components/Chip';

import ChipDefault from '../../demos/chip/ChipDefault.vue';
import ChipDefaultSrc from '../../demos/chip/ChipDefault.vue?raw';
import ChipVariants from '../../demos/chip/ChipVariants.vue';
import ChipVariantsSrc from '../../demos/chip/ChipVariants.vue?raw';
import ChipIcons from '../../demos/chip/ChipIcons.vue';
import ChipIconsSrc from '../../demos/chip/ChipIcons.vue?raw';
import ChipAvatar from '../../demos/chip/ChipAvatar.vue';
import ChipAvatarSrc from '../../demos/chip/ChipAvatar.vue?raw';
import ChipGroupSelection from '../../demos/chip/ChipGroupSelection.vue';
import ChipGroupSelectionSrc from '../../demos/chip/ChipGroupSelection.vue?raw';
import ChipDisabled from '../../demos/chip/ChipDisabled.vue';
import ChipDisabledSrc from '../../demos/chip/ChipDisabled.vue?raw';

const props = ref({
  variant: 'filter',
  elevated: false,
  disabled: false,
  leadingIcon: undefined,
  trailingIcon: undefined,
  avatarSrc: undefined,
  selectedIcon: 'check',
});

const selected = ref(false);
</script>

# Chip

Chip 支持辅助、建议、筛选和输入等场景，并统一提供选择、图标和头像功能。

<DemoContainer :viewport="false">
  <Chip v-bind="props" v-model="selected">Chip</Chip>
</DemoContainer>

使用 `size` 匹配单行字段或 Button 的尺寸（`extra-small`、`small` 或 `medium`）。Chip 默认使用 `extra-small`；compact 预设会将其继承尺寸设为 `small`。可通过应用级 `chipDefaults.size` 选项，或使用 `provideM3Defaults` 为子树设置尺寸。提供 ref 时会保持响应性。Chip 显式设置的 `size` 属性优先；未显式设置且没有继承尺寸时，Chip 使用 `extra-small`。

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { provideM3Defaults } from '@chillet/m3-vue';

const size = ref<'extra-small' | 'small' | 'medium'>('small');
provideM3Defaults({ chipDefaults: { size } });
</script>
```

## 示例

### 默认

<DemoContainer :src="ChipDefaultSrc" :viewport="false">
  <ChipDefault />
</DemoContainer>

### 变体

<DemoContainer :src="ChipVariantsSrc" :viewport="false">
  <ChipVariants />
</DemoContainer>

### 图标

<DemoContainer :src="ChipIconsSrc" :viewport="false">
  <ChipIcons />
</DemoContainer>

### 头像

<DemoContainer :src="ChipAvatarSrc" :viewport="false">
  <ChipAvatar />
</DemoContainer>

### 选择组

<DemoContainer :src="ChipGroupSelectionSrc" :viewport="false">
  <ChipGroupSelection />
</DemoContainer>

### 禁用

<DemoContainer :src="ChipDisabledSrc" :viewport="false">
  <ChipDisabled />
</DemoContainer>

## 参考

<AnatomyTable scope="chip" />

<ApiTable component="Chip" v-model="props" :exclude="['value', 'name', 'ariaLabel']" />

<StyleTokenTable component="Chip" />
