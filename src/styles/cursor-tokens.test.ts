import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const componentsDirectory = 'src/components';
const tokenStyles = readFileSync('src/styles/themes/default.css', 'utf8');

function collectStyleFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      return collectStyleFiles(path);
    }

    return entry.isFile() && /\.(?:css|vue)$/.test(entry.name) ? [path] : [];
  });
}

function readStyles(directory: string) {
  return collectStyleFiles(directory).map((path) => {
    const source = readFileSync(path, 'utf8');
    const styles = path.endsWith('.css')
      ? source
      : Array.from(source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), (match) => match[1]).join('\n');
    return { path, styles };
  });
}

const componentStyles = readStyles(componentsDirectory);
const projectStyles = [
  ...componentStyles,
  ...readStyles('docs/.vitepress/components'),
  ...readStyles('docs/.vitepress/theme'),
];

describe('semantic cursor tokens', () => {
  it('keeps the backward-compatible action and link defaults', () => {
    expect(tokenStyles).toContain('--md-cursor-action: pointer;');
    expect(tokenStyles).toContain('--md-cursor-link: pointer;');
  });

  it('rejects hard-coded pointer cursors in component and documentation site styles', () => {
    const filesWithBarePointer = projectStyles
      .filter(({ styles }) => /(?:^|[;{\n])\s*cursor\s*:\s*pointer\b/.test(styles))
      .map(({ path }) => path);

    expect(filesWithBarePointer).toEqual([]);
  });

  it('rejects references to unknown cursor tokens', () => {
    const publicTokens = new Set(['--md-cursor-action', '--md-cursor-link']);
    const unknownReferences = projectStyles.flatMap(({ path, styles }) =>
      Array.from(styles.matchAll(/\bvar\(\s*(--md-cursor-[\w-]+)/g), (match) => match[1]!)
        .filter((token) => !publicTokens.has(token))
        .map((token) => `${path}: ${token}`),
    );

    expect(unknownReferences).toEqual([]);
  });

  it('routes real component links through the link cursor token', () => {
    const linkSelectors = [
      '.m3-breadcrumb-link:any-link',
      '.m3-button:any-link',
      '.m3-fab-menu-item:any-link',
      '.m3-fab:any-link',
      '.m3-icon-button:any-link',
      '.m3-item:any-link',
      '.m3-menu-item:any-link',
      '.m3-navigation-drawer-item:any-link',
      '.m3-navigation-rail-item:any-link',
      '.m3-tab:any-link',
    ];
    const allComponentStyles = componentStyles.map(({ styles }) => styles).join('\n');

    for (const selector of linkSelectors) {
      expect(allComponentStyles).toContain(`${selector} {\n    cursor: var(--md-cursor-link);`);
    }
  });

  it('preserves cursors with distinct interaction semantics', () => {
    const allComponentStyles = componentStyles.map(({ styles }) => styles).join('\n');

    expect(allComponentStyles).toContain('cursor: grabbing;');
    expect(allComponentStyles).toContain('cursor: inherit;');
    expect(allComponentStyles).toContain('cursor: default;');
  });
});
