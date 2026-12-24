# Select rendering results

Local headed Chrome 157.0.8103.38 on Mesa 26.2.7, Intel Graphics (ARL) via ANGLE, DPR 3.125.
Chrome reported hardware rasterization and GPU compositing enabled. [Method and commands](README.md).
The test uses the actual m3-vue components in an isolated production fixture. It does not run the Loom editor.

## Four rotating rounds

Median milliseconds to a frame check with the expected active row visible. Scroll p95 pools 120 animation-frame
intervals per case. Small differences are noisy. For example, 102-row opening ranged from 21.9 to 48.5 ms for
TanStack and 27.1 to 73.3 ms for Virtua.

| Operation                 | Progressive | TanStack 3.14.0 | Virtua 0.56.1 | Vue Virtual Scroller 3.0.5 |
| ------------------------- | ----------: | --------------: | ------------: | -------------------------: |
| Open 50 plain             |        30.9 |            42.0 |          41.9 |                       57.8 |
| Open 102 custom           |        36.9 |            33.8 |          39.1 |                       51.4 |
| Reopen 102 custom         |        44.4 |            24.8 |          31.8 |                       27.1 |
| Filter 102 from top       |       220.5 |            17.0 |          19.3 |                       23.9 |
| Filter 102 after End      |       706.9 |            42.0 |          42.5 |                       41.4 |
| Scroll 102 p95            |       100.1 |            16.7 |          16.8 |                       16.8 |
| Open 200 mixed            |        21.8 |            40.0 |          65.1 |                       41.0 |
| Open 1,000 mixed          |        41.8 |            34.0 |          42.6 |                       34.7 |
| Scroll 1,000 p95          |       149.9 |            16.8 |          16.7 |                       16.8 |
| Open 10,000 mixed         |       310.0 |            45.8 |          34.4 |                      172.4 |
| Open 10,000 selected last |       304.0 |            40.5 |          48.8 |                      497.9 |
| Scroll 10,000 p95         |           — |            16.8 |          16.7 |                      100.0 |

The progressive list retained 102 mounted buttons after scrolling the custom list. TanStack retained 18,
Virtua 13 and Vue Virtual Scroller 19. Only the progressive list runs Vue TransitionGroup filter animations.
The filtering differences include that behavior change. The 10,000-row progressive run was limited to opening
after an extended stall in the pilot.

Gzipped JavaScript in these fixture builds increased by 11,536 bytes (TanStack), 4,068 bytes (Virtua) and
12,453 bytes (Vue Virtual Scroller) over the 64,265-byte baseline. These are incremental bundle costs with
the existing default list still available.

## Reusing MenuItem

When the visible window moved, 12 of the 13 original buttons in the custom list and 10 of 13 in the mixed
list remained mounted with different option IDs. The keyed control retained zero rebound buttons. The
test checked cleanup of active descendant references and simulated a press before jumping back to the top.
The implementation uses the dynamic-height scroller even for the single-line case.

Median renderer TaskDuration (ms) across the same 30 scroll steps and settling period:

| Run                        | 102 reuse | 102 keyed | 1,000 reuse | 1,000 keyed |
| -------------------------- | --------: | --------: | ----------: | ----------: |
| Four-way scroll, 4 rounds  |     582.4 |     343.8 |       474.9 |       535.3 |
| Alternating pair, 8 rounds |     326.6 |     308.4 |       427.7 |       403.1 |

Reuse took less main-thread time in 3 of 8 paired rounds for each size. In the paired run, the fraction
of frame intervals over 25 ms dropped from 5.8% to 1.7% for 102 rows and from 7.9% to 6.7% for 1,000.
The first scroll run showed the opposite direction for both sizes. This fixture provides no consistent
evidence for choosing the library on the basis of button reuse alone.
