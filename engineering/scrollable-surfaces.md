# Scrollable surfaces

## Scroll ownership and clipping

Choose which content moves, which controls stay visible, and which edge should carry the scrollbar. A Dialog, BottomSheet or SideSheet keeps the headline and actions outside its content scrollport. Menu and virtualized Select already provide a scroll element. Reuse it and put content padding inside it. An extra scrollport inside a padded wrapper insets the track and can hide the last item from keyboard navigation.

Keep an outer positioner free to paint the surface's shadow. Clip the scrollable surface at its rounded border so a native scrollbar track and thumb follow the inner edge. Inside Dialog and sheets, the visual-overflow inset gives slot content room to paint a floating label, outline or shadow at either end without moving the slot content or increasing the surface size. Internal scrollports such as the DatePicker year list can be sized for their known children. See the [public scroll layout and inset examples](../docs/guides/scrollable-content-visual-overflow.md).

## Browser verification

Run `pnpm exec tsx tests/browser/scrollbars/run.ts`. For a new rounded scrollable surface, exercise it in the [scrollbar fixture](../tests/browser/scrollbars/run.ts) and use its [rounded-corner check](../tests/browser/scrollbars/roundedCorners.ts).

1. Use short content first. Inspect the outer shadow and the first and last child's focus outline or shadow.
2. With overflowing content, use a native scrollbar that takes up layout space. Scroll to both ends and move keyboard focus to the last control. Check that it stays visible and that the heading and actions stay fixed.
3. Inspect the track and thumb against the inner radius at both ends. A track that matches the surface can conceal a square corner. The fixture uses contrasting colors for this check and exercises light and dark schemes.
