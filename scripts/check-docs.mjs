import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { locales } from '../docs/.vitepress/locales.ts';

const root = fileURLToPath(new URL('../docs/', import.meta.url));
const pages = [];
function collect(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) collect(path);
    else if (entry.name.endsWith('.md')) pages.push(path);
  }
}
collect(root);
const errors = [];
const localeDirectories = ['', ...Object.keys(locales).filter((locale) => locale !== 'root')];
const pageNames = new Set(pages.map((page) => relative(root, page)));
const translationSources = new Map();
for (const name of pageNames) {
  // The package README is tooling documentation, not a localized site page.
  if (name === 'README.md') continue;
  const [directory, ...segments] = name.split(sep);
  const pagePath = localeDirectories.includes(directory) ? segments.join(sep) : name;
  if (!translationSources.has(pagePath)) translationSources.set(pagePath, name);
}
for (const [pagePath, source] of translationSources) {
  for (const directory of localeDirectories) {
    const counterpart = join(directory, pagePath);
    if (!pageNames.has(counterpart)) errors.push(`${source}: missing translation ${counterpart}`);
  }
}

for (const page of pages) {
  const name = relative(root, page);
  const content = readFileSync(page, 'utf8').replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '');
  // Check authored local Markdown links. VitePress validates rendered page links during its build.
  for (const match of content.matchAll(/\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)) {
    const href = match[1];
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(href)) continue;
    const path = decodeURIComponent(href.split(/[?#]/)[0]);
    if (!path) continue;
    const target = path.startsWith('/') ? resolve(root, `.${path}`) : resolve(dirname(page), path);
    const candidates =
      extname(target) === '.html'
        ? [target.slice(0, -5) + '.md']
        : extname(target)
          ? [target]
          : [target + '.md', join(target, 'index.md')];
    if (!candidates.some(existsSync)) errors.push(`${name}: missing link target ${href}`);
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Documentation checks passed: ${pages.length} pages, locale coverage and local links.`);
}
