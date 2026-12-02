---
title: Icon
---

<script setup lang="ts">
import { ref } from 'vue';
import { Icon } from '@/components/Icon';

import IconDefault from '../demos/icon/IconDefault.vue';
import IconDefaultSrc from '../demos/icon/IconDefault.vue?raw';

const props = ref({
  name: 'settings',
});
</script>

# Icon

The icon component renders Material Symbols names directly, making it easy to reuse the same icon tokens across the library and docs.
Standalone icons are 24px at default density and scale, independent of the surrounding text size. Use the `inline` variant when an icon should
follow the surrounding text size and weight.

<DemoContainer :viewport="false">
  <div style="display: grid; justify-items: center; gap: 0.75rem;">
    <Icon v-bind="props" />
    <code>{{ props.name }}</code>
  </div>
</DemoContainer>

## Examples

### Default

<DemoContainer :src="IconDefaultSrc" :viewport="false">
  <IconDefault />
</DemoContainer>

## Sizing and custom sources {#icon-sizing}

Use `--md-icon-scale` (0.5–2) to scale automatic icon sizes across controls. Set the component's icon-size token or pass `size` to an individual Icon for an explicit size. Inline icons default to `1em`.

For an SVG with built-in whitespace, set `contentRatio` to the nominal visible fraction of its canvas (0.1–1). Material Symbols default to 5/6 and SVG slots to 1. Set `--md-icon-content-ratio` on a wrapper shared by icons from one source, or override it on an instance. Calibration scales the drawing around its center while preserving the layout box and hit target.

```vue
<Icon :content-ratio="0.75">
  <svg viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="12" r="9" />
  </svg>
</Icon>
```

Compare sizes and source calibration in the [icon sizing playground](../guides/icon-sizing).

## Reference

<AnatomyTable scope="icon" />

<ApiTable component="Icon" v-model="props" />

<StyleTokenTable component="Icon" />
