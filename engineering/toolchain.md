# Toolchain

This repository uses pnpm for dependencies and scripts. Vite builds the library, Vitest runs unit tests, Oxfmt formats files, and Oxlint checks code. Their settings live in `vite.config.ts`, `.oxfmtrc.json`, and `.oxlintrc.json` respectively.

Run the toolchain on Node.js 24.15 or newer in the 24.x line, Node.js 22.22.2 or newer in the 22.x line, or Node.js 26 or newer. These versions satisfy the jsdom test environment's Node.js requirement.

Run these commands from the repository root:

```sh
pnpm install
pnpm run build
pnpm run test
pnpm run typecheck
pnpm run fmt:check
pnpm run lint
pnpm run check
pnpm run docs:dev
pnpm run docs:check
pnpm run docs:build
pnpm run test:browser
pnpm run test:package
```

`pnpm run check` combines formatting, lint, type checking, the semantic cursor checks for component and documentation site styles, and documentation translation-pair/local-link checks. Use `pnpm exec vitest run <file>` for focused tests. Run `pnpm run check` before publishing or submitting changes.

The repository has no ordinary Vite application entry. Use `pnpm run docs:dev` for the documentation site. The browser fixtures and benchmarks have their own run instructions.

Documentation structure and page authoring conventions are described in [Documentation](documentation.md).

## Theme generation

`src/theme/palette.json` defines the reference color families and tones used by both the presets and `createColorTheme`.
`src/theme/color-roles.json` maps system colors to palette tones. The preset generator and the named theme CSS generator share these mappings and the declarations in `src/theme/color-rules.ts`.
`src/theme/tokens.json` owns the other default theme tokens, and `src/theme/compact.json` owns compact typography values.
`src/presets/definitions.ts` owns complete presets, shared by plugin entries, theme generation and the documentation editor. `src/theme/presets.ts` supplies typography token maps. Run `pnpm run themes:generate`
after editing theme data; `build` runs it automatically. Commit `src/styles/color-roles.css` and both generated files in `src/styles/themes/` so source
fixtures and the documentation dev server can load a selected theme immediately. Consumers load shared `style.css`
and one preset entry. Preset entries preserve their public theme CSS imports in the published modules; these imports must remain external to the library build so theme tokens never leak into shared `style.css`. Component density rules are documented in [Density](density.md).

## Floating surface visual checks

Run `pnpm exec tsx tests/browser/overlay-appearance/run.ts` to check real menus, nested menus, Select/Combobox dropdowns, Popover, Dialog, and a consumer-owned native dialog in light/dark schemes on two backgrounds. The test covers hover, selection, keyboard navigation, scrolling, viewport-edge placement, shared tokens, and component border overrides. Screenshots and side-by-side comparisons are written to `.tmp/overlay-appearance/`.

Browser runners use `openFixture(page, url)` from `tests/browser/fonts.ts`. It loads the pinned development dependency
`material-symbols` locally and awaits the actual font face before geometry assertions or screenshots. A missing or
failed font is a test failure; browser tests do not depend on Google Fonts, another checkout, or font-path environment
variables. After a reload or when testing an independently created iframe/Document, call `loadTestFonts(pageOrFrame)`.
Use this helper for new browser fixtures as well. `CHROME_PATH` selects a local Chrome binary.

Run `pnpm exec tsx tests/browser/density/run.ts` for the density scale, component lower bounds, inherited and reset
subtrees, unchanged typography, multiline growth, selection/dialog boundaries, and explicit dimension overrides.
Screenshots are written to `.tmp/density/`.

Run `pnpm run docs:dev --host 127.0.0.1`, then `pnpm exec tsx tests/browser/docs-customization/run.ts` to verify the
documentation customization Popover, nested selectors, live theme/type/shape/default changes,
persistence, reset and mobile scroll boundaries. Set `DOCS_URL` when the dev server is not on port 5173.
Screenshots are written to `.tmp/docs-customization/`.

To check that the color mode button has the correct accessible name after a production reload, run
`pnpm run docs:build` and `pnpm run docs:preview --host 127.0.0.1`, then run the same customization suite with
`DOCS_URL` set to the preview URL.

With the documentation server running, use `pnpm exec tsx tests/browser/field-layout/run.ts` to verify inherited
field gap tokens, independent row/column overrides, density and label-clearance separation, and the responsive preview.
It accepts `DOCS_URL` and writes screenshots to `.tmp/field-layout/`.

With the documentation server running, use `pnpm exec tsx tests/browser/local-colors/run.ts` to check the Styling
guide's Button states, Card controls and teleported warning Dialog in both color schemes. It accepts `DOCS_URL`
and writes screenshots to `.tmp/local-colors/`.
