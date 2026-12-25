---
title: DatePicker
---

<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@/components/Button';
import type { DatePickerModelValue } from '@/components/DatePicker';
import { DatePicker } from '@/components/DatePicker';
import { TextField } from '@/components/TextField';

import DatePickerDefault from '../../demos/date-picker/DatePickerDefault.vue';
import DatePickerDefaultSrc from '../../demos/date-picker/DatePickerDefault.vue?raw';
import DatePickerModal from '../../demos/date-picker/DatePickerModal.vue';
import DatePickerModalSrc from '../../demos/date-picker/DatePickerModal.vue?raw';
import DatePickerConstraints from '../../demos/date-picker/DatePickerConstraints.vue';
import DatePickerConstraintsSrc from '../../demos/date-picker/DatePickerConstraints.vue?raw';

const props = ref({
  variant: 'auto',
  min: '',
  max: '',
  firstDayOfWeek: 0,
});

const modelValue = ref<DatePickerModelValue>('2026-04-28');
const open = ref(false);
const anchorEl = ref<HTMLElement>();
const anchorName = '--date-picker-doc-anchor';
const textFieldValue = ref('2026-04-28');
</script>

# DatePicker

DatePicker 是独立的日期选择界面。TextField 在 `type="date"` 和 `type="datetime-local"` 时会自动使用它。

<DemoContainer>
  <div style="display: grid; gap: 1rem; max-inline-size: 22rem;">
    <span ref="anchorEl" :style="{ 'anchor-name': anchorName }" style="display: inline-flex;">
      <Button variant="outlined" @click="open = true">{{ modelValue ?? '选择日期' }}</Button>
    </span>
    <DatePicker v-bind="props" v-model="modelValue" v-model:open="open" :anchor-name="anchorName" :anchor-element="anchorEl" />
    <TextField v-model="textFieldValue" type="date" label="TextField 日期" />
  </div>
</DemoContainer>

原生弹出层关闭时会触发 `update:open(false)`。DatePicker 自身的退出动画结束后会触发 `closed`。退出期间会保留当前日历视图，动画结束后再重置。

## 密度

DatePicker 和 DateRangePicker 继承 `--md-density`。日期单元格保持等宽等高，日历宽度、星期行、月份／年份列表和操作间距会随密度调整。视口较窄时，单元格会限制在可用列宽内。显式设置的组件尺寸 token 优先。

## 星期起始日

`firstDayOfWeek` 使用 `0` 表示星期日，`6` 表示星期六。显式属性优先于 `datePickerContextKey` 中的 `firstDayOfWeek`；否则根据配置的区域设置或浏览器区域设置确定星期起始日。

可通过 `M3VuePlugin` 设置 `datePickerDefaults.firstDayOfWeek`，或使用 `provideM3Defaults` 设置子树默认值。TextField 内嵌的日期选择器会继承相同偏好。详见[组件默认值](/zh-Hans/getting-started#组件默认值)。

## 示例

### 默认

<DemoContainer :src="DatePickerDefaultSrc">
  <DatePickerDefault />
</DemoContainer>

### 模态模式

<DemoContainer :src="DatePickerModalSrc">
  <DatePickerModal />
</DemoContainer>

### 限制条件

<DemoContainer :src="DatePickerConstraintsSrc">
  <DatePickerConstraints />
</DemoContainer>

## 参考

<AnatomyTable scope="date-picker" />

<ApiTable component="DatePicker" v-model="props" :exclude="['id', 'anchorName', 'anchorElement', 'locale', 'today']" />

<StyleTokenTable component="DatePicker" />
