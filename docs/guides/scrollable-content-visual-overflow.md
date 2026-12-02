---
title: Scrollable content
---

<script setup lang="ts">
import ScrollableContentVisualOverflow from '../demos/guides/ScrollableContentVisualOverflow.vue';
import ScrollableContentVisualOverflowSrc from '../demos/guides/ScrollableContentVisualOverflow.vue?raw';
</script>

# Scrollable content

## Choosing the scroll region

Decide which content should move and which controls should stay visible. If the component already provides
a scroll region, reuse it. For example, a Dialog's body scrolls between its headline and actions. A long
[Menu](../components/menu#scrollable-menu) uses `<MenuContainer scrollable>` to keep the scrollbar inside its rounded border. In a virtualized
[Select](../components/select), give the virtualizer the list slot's existing `scrollElement`.

For a custom panel, constrain the available height and put `overflow: auto` on the region whose edge should
carry the scrollbar. Put content padding inside that region. Keep an outer positioning wrapper clear of
clipping when a descendant surface paints a shadow beyond it.

## Visual overflow inside dialogs and sheets

Dialog, BottomSheet, and SideSheet keep their headline and actions visible while public content scrolls. Their content
scrollports include a default block-axis visual-overflow inset so ordinary descendant elevation, focus indicators,
floating labels, outlines, and small transforms are not clipped at the first or last scroll position.

The inset expands the scrollport's effective painting area without changing slot content alignment, the surface size,
or the visual spacing between the headline, content, and actions. Inline content padding already provides equivalent
space at the start and end edges.

For content in a Popover, adjust `--md-popover-padding` to reserve space on all four sides.

<DemoContainer :src="ScrollableContentVisualOverflowSrc" :viewport="false">
  <ScrollableContentVisualOverflow />
</DemoContainer>

## Component tokens

Each surface exposes its own token and defaults to `0.5rem`:

| Component   | Token                                             |
| ----------- | ------------------------------------------------- |
| Dialog      | `--md-dialog-content-visual-overflow-inset`       |
| BottomSheet | `--md-bottom-sheet-content-visual-overflow-inset` |
| SideSheet   | `--md-side-sheet-content-visual-overflow-inset`   |

Increase the inset when authored content deliberately uses a larger shadow or transform. Set it to `0px` only when
the content is intentionally full-bleed or clipping is part of the design.

```css
.large-elevation-dialog {
  --md-dialog-content-visual-overflow-inset: 1rem;
}
```

This contract covers visual effects attached to normal content. Nested menus, tooltips, popovers, and other floating
surfaces should still use their component's top-layer behavior instead of relying on an ancestor's inset.
