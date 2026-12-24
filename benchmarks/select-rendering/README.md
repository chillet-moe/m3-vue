# Select rendering benchmark

Run from the repository root with a desktop session. Set `CHROME_PATH` if stable Chrome is not installed at
`/usr/bin/google-chrome-stable`. Keep Chrome visible and avoid other GPU workloads.

```sh
pnpm exec tsx benchmarks/select-rendering/run.ts 4
pnpm exec tsx benchmarks/select-rendering/run.ts 4 --scroll
pnpm exec tsx benchmarks/select-rendering/run.ts 8 --pair
node benchmarks/select-rendering/report.mjs
```

The first argument sets the round count. Subsequent numbers optionally restrict the list sizes.
Each variant has a separate production build. Chrome runs headed at 800 × 680 CSS pixels and DPR 3.125.
The runner checks hardware compositing and rasterization, rotates the variant order, and warms up each page
with 50 options when running multiple rounds. Raw samples and scroll screenshots go to
`.tmp/select-rendering/{all,scroll,pair}`.

## What to compare

- Progressive uses the current built-in list, including filtering transitions. The three virtual renderers use
  the existing list slot, scrollport and SelectItem. They do not animate filter results.
- The 102-option Combobox uses a custom color marker. Mixed lists have supporting text every fifth item.
  The last-item case opens Select with the final value selected, then navigates Home.
- Each timing starts at a synthetic DOM action. The runner records the Vue flush and checks the active option
  after each animation frame in a timer task. The report uses the first successful check of ARIA position,
  list size and visible bounds. This includes frame scheduling and does not measure physical display latency.
- Scroll samples advance by up to 144 CSS pixels per frame for 30 frames. The report pools frame intervals
  for p95. Other timings are medians in milliseconds. The list is filtered to every fourth option after End.
  The 102-option case also filters immediately after reopening without scrolling.
- The progressive 10,000-option runs measure opening only. Progressive filtering stops at 200 options due to
  long main-thread stalls. Missing values are omitted from the comparisons.
- The separate scroll run compares Recycle with Keyed using the same Vue Virtual Scroller implementation.
  Keyed recreates the MenuItem button when its option changes. The Recycle build alone removes its key,
  releases the old option ref, clears the old ripple and passes the row ID to the activation directive.
  The runner counts actual DOM reuse and checks ripple transfer on a jump back to the start.
  Chrome TaskDuration includes the 30 steps and a 120 ms settling period. Screenshot and press checks follow
  measurement. The pair run repeats just Recycle and Keyed in alternating order. Buffer sizes and measurement policies are specific to each renderer.
