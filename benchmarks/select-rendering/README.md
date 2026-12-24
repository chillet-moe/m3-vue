# Select rendering benchmark

Run `pnpm exec tsx benchmarks/select-rendering/run.ts 6` in a desktop session with Chrome visible.
Set `CHROME_PATH` to override the Chrome executable. The runner checks for hardware compositing
and rasterization, builds a production fixture and rotates the order of the three rendering modes.
Each size starts with one untimed round.

The benchmark compares automatic rendering with forced full and virtual lists up to 102 options.
It exercises automatic rendering alone for 1,000 and 10,000 options. The 102-option case has custom
leading markers. Larger lists use mixed heights.

The console shows median milliseconds to the first frame check with the expected active option
fully visible, plus the mounted row count before filtering. Filtering retains every fourth item.
Raw timings, including Vue flush times, are in `.tmp/select-rendering/production/results.json`.
