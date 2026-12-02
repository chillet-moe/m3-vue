# Bundled Docs

This package publishes a curated subset of the `docs/` directory for local inspection by editors, agents, and other tooling.

## Start Here

- `docs/getting-started.md` covers installation, plugin registration, and auto import setup.
- `docs/components/*.md` documents components.
- `docs/directives/*.md` documents directives.
- `docs/functions/*.md` documents programmatic APIs.
- Start with [Customization](./guides/styling.md) for presets, CSS tokens and cursor policy. [Field layout](./guides/field-layout.md) covers labels and spacing across inputs.
- The [composables index](./guides/composables.md) links custom interaction tasks to their component examples and API references.
- `docs/utilities/*.md` covers elevation, list grouping, SVG shape paths and state layers.
- `docs/zh-Hans/` contains Simplified Chinese counterparts to the English pages.
- `docs/demos/**/*.vue` contains the example source used by many component pages.

## Notes

- Many markdown pages include VitePress-only components such as `<ApiTable />`, `<SourceApiTable />`, `<AnatomyTable />`, `<StyleTokenTable />`, and `<DemoContainer />`.
- When a page references demo source via `...Src` imports, read the matching file under `docs/demos/` for the concrete example implementation.
- API tables rendered by VitePress are supplementary. Public runtime and type definitions in `dist/` remain the source of truth for shipped code.
