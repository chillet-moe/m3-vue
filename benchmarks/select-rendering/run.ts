import { resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { build, preview } from 'vite';
import vue from '@vitejs/plugin-vue';
import { createScopeBoundaryVueOptions } from '@chillet/vue-scope-boundary/vite';
import { chromium } from 'playwright';
import { openFixture } from '../../tests/browser/fonts';
const root = import.meta.dirname;
const out = resolve('.tmp/select-rendering/production');
const variants = ['full', 'virtual', 'auto'] as const;
const rounds = Number(process.argv[2] ?? 6);
const sizes = [8, 16, 24, 32, 50, 102, 1000, 10000];
await mkdir(out, { recursive: true });
const config = {
  root,
  configFile: false as const,
  logLevel: 'error' as const,
  build: { outDir: out, emptyOutDir: true },
};
await build({
  ...config,
  plugins: [vue(createScopeBoundaryVueOptions())],
  resolve: { alias: { '@': resolve('src') } },
  css: { postcss: process.cwd() },
});
const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } });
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
  await openFixture(page, server.resolvedUrls!.local[0]!);
  const results = [];
  for (const count of sizes) {
    // Avoid mounting thousands of full MenuItems in the control group.
    const modes = count > 102 ? (['auto'] as const) : variants;
    for (let r = -1; r < rounds; r++) {
      for (let i = 0; i < modes.length; i++) {
        const mode = modes[(i + r + modes.length) % modes.length]!;
        const data = await page.evaluate(
          ({ count, mode }) => window.sample(count, mode === 'auto' ? undefined : mode === 'virtual'),
          { count, mode },
        );
        if (r >= 0) results.push({ count, mode, ...data });
      }
    }
    for (const mode of modes) {
      const group = results.filter((x) => x.count === count && x.mode === mode);
      const median = (key: 'open' | 'filter') => {
        const times = group.map((x) => x[key].frame).sort((a, b) => a - b);
        return ((times[Math.floor((times.length - 1) / 2)]! + times[Math.floor(times.length / 2)]!) / 2).toFixed(1);
      };
      console.log({ count, mode, open: median('open'), filter: median('filter'), rows: group[0]!.rows });
    }
  }
  await writeFile(resolve(out, 'results.json'), JSON.stringify({ env, results }, null, 2));
} finally {
  await browser.close();
  await server.close();
}
