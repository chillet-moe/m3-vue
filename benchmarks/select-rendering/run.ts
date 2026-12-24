import { resolve } from 'node:path';
import { mkdir, writeFile, readdir, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { build, preview } from 'vite';
import vue from '@vitejs/plugin-vue';
import { createScopeBoundaryVueOptions } from '@chillet/vue-scope-boundary/vite';
import { chromium } from 'playwright';
import { openFixture } from '../../tests/browser/fonts';
const root = import.meta.dirname;
const pair = process.argv.includes('--pair');
const scrollOnly = pair || process.argv.includes('--scroll');
const out = resolve('.tmp/select-rendering', pair ? 'pair' : scrollOnly ? 'scroll' : 'all');
const variants = pair
  ? ['Recycle', 'Keyed']
  : scrollOnly
    ? ['TanStack', 'Virtua', 'Recycle', 'Keyed']
    : ['TanStack', 'Virtua', 'Recycle', 'Progressive'];
const args = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const rounds = Number(args[0] ?? 4);
const sizes = args.slice(1).map(Number);
const cases = (
  scrollOnly
    ? ['102:custom', '1000:mixed']
    : ['50:plain', '102:custom', '200:mixed', '1000:mixed', '10000:mixed', '10000:last']
).filter((x) => !sizes.length || sizes.includes(Number(x.split(':')[0])));
await mkdir(out, { recursive: true });
const bytes: Record<string, number> = {};
for (const name of variants) {
  const outDir = resolve(out, name);
  await build({
    root,
    base: './',
    configFile: false,
    logLevel: 'error',
    plugins: [
      vue(createScopeBoundaryVueOptions()),
      {
        name: 'benchmark-renderer',
        enforce: 'pre',
        // Limit the experiment to this build. Recycling would otherwise recreate the whole button.
        transform(code, id) {
          if (name !== 'Recycle') return;
          if (id.endsWith('/SelectItem.vue'))
            return code
              .replace(':key="option.value"', 'v-rebind="option.value"')
              .replace(
                'const optionProps = context.useOptionProps',
                `import {recyclingProps,vRebind} from '${resolve(root, 'rebind.ts')}';\nconst getProps = context.useOptionProps`,
              )
              .replace('defineSlots<', 'const optionProps = recyclingProps(getProps);\ndefineSlots<');
          if (id.endsWith('/MenuItem.vue'))
            return code.replace('[slotProps.selected, selectionValue]', '[slotProps.selected, $attrs.id]');
        },
        resolveId(id) {
          if (id === 'benchmark-renderer')
            return name === 'Progressive'
              ? '\0ordinary'
              : resolve(root, (name === 'Keyed' ? 'Recycle' : name) + 'List.vue');
        },
        load(id) {
          if (id === '\0ordinary') return 'export default null';
        },
      },
    ],
    resolve: { alias: { '@': resolve('src') } },
    css: { postcss: process.cwd() },
    build: { outDir, emptyOutDir: true },
  });
  let size = 0;
  for (const file of await readdir(resolve(outDir, 'assets')))
    if (file.endsWith('.js')) size += gzipSync(await readFile(resolve(outDir, 'assets', file))).length;
  bytes[name] = size;
}
const server = await preview({
  configFile: false,
  root,
  build: { outDir: out },
  preview: { host: '127.0.0.1', port: 0 },
});
const browser = await chromium.launch({
  headless: false,
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable',
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--disable-features=OverlayScrollbar,FluentOverlayScrollbar'],
});
try {
  const { gpu } = await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo');
  const env = {
    chrome: browser.version(),
    renderer: String(gpu.auxAttributes?.glRenderer ?? ''),
    features: gpu.featureStatus,
    bytes,
  };
  console.log(env);
  if (
    !env.renderer ||
    /swiftshader|llvmpipe/i.test(env.renderer) ||
    env.features?.gpu_compositing !== 'enabled' ||
    env.features.rasterization !== 'enabled'
  )
    throw Error('Hardware acceleration unavailable');
  const page = await browser.newPage({ viewport: { width: 800, height: 680 }, deviceScaleFactor: 3.125 });
  page.on('pageerror', (e) => console.error(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text());
  });
  const results = [];
  if (scrollOnly) {
    await page.exposeFunction('capture', async (tag: string) => {
      const variant = new URL(page.url()).pathname.split('/')[1];
      await page.screenshot({ path: resolve(out, variant + '-' + tag + '.png'), scale: 'css' });
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    let previous: Record<string, number> | undefined;
    await page.exposeFunction('measureTasks', async () => {
      const { metrics } = await cdp.send('Performance.getMetrics');
      const now = Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
      if (!previous) {
        previous = now;
        return {};
      }
      const start = previous;
      previous = undefined;
      return Object.fromEntries(
        ['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'].map((k) => [
          k,
          1000 * (now[k] - start[k]),
        ]),
      );
    });
  }
  for (let r = 0; r < rounds; r++) {
    for (let v = 0; v < variants.length; v++) {
      const name = variants[(v + r) % variants.length]!;

      await openFixture(page, new URL(name + '/index.html', server.resolvedUrls!.local[0]).href);
      const run = (count: number, scenario: Parameters<Window['sample']>[1], frames: number, only = false) =>
        page.evaluate(([n, s, f, o, shot]) => window.sample(n, s, f, o, shot), [
          count,
          scenario,
          frames,
          only,
          only && r === 0,
        ] as const);
      if (rounds > 1) await run(50, 'plain', 8);
      for (const scenario of cases) {
        const [n, s] = scenario.split(':');
        try {
          const data = await run(+n, s as Parameters<Window['sample']>[1], s === 'last' ? 0 : 30, scrollOnly);
          if (scrollOnly && name === 'Recycle' && (!data.reused || !data.rebound))
            throw Error('No rebound option observed');
          const { gaps, ...summary } = data;
          console.log(
            r,
            name,
            JSON.stringify(summary, (k, v) => (typeof v === 'number' ? +v.toFixed(1) : v)),
            gaps.length ? Math.max(...gaps) : null,
          );
          results.push({ r, name, ...data });
        } catch (error) {
          if (!(error instanceof Error)) throw error;
          console.error(name, scenario, error.message.slice(0, 500));
          results.push({ r, name, scenario, error: error.message });
        }
        await writeFile(resolve(out, 'results.json'), JSON.stringify({ env, results }, null, 2));
      }
    }
  }
  if (results.some((row) => 'error' in row)) process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
