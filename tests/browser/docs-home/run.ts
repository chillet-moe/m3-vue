import assert from 'node:assert/strict';
import { chromium, type Page } from 'playwright';
import { verifyRoundedCorners } from '../scrollbars/roundedCorners';
import { openFixture } from '../fonts';

async function assertHomeLinksLeftAligned(page: Page) {
  const links = page.locator('.home-guide-grid a, .home-component-grid a');
  const positions = await links.evaluateAll((elements) =>
    elements.map((link) => {
      const style = getComputedStyle(link);
      const contentStart =
        link.getBoundingClientRect().left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const icon = link.querySelector('[data-part="leading"]');
      const title = link.querySelector('[data-part="title"]')!;
      const text = document.createRange();
      text.selectNodeContents(title);
      return {
        label: title.textContent,
        iconOffset: icon ? icon.getBoundingClientRect().left - contentStart : undefined,
        textOffset: text.getBoundingClientRect().left - title.getBoundingClientRect().left,
      };
    }),
  );
  for (const { label, iconOffset, textOffset } of positions) {
    if (iconOffset !== undefined) assert(Math.abs(iconOffset) < 1, `${label}: leading icon offset ${iconOffset}px`);
    assert(Math.abs(textOffset) < 1, `${label}: title text offset ${textOffset}px`);
  }
}

async function assertDocsThemeOrder(page: Page) {
  const result = await page.evaluate(() => {
    const heading = document.querySelector('.vp-doc h1')!;
    const subheading = document.querySelector('.vp-doc h2')!;
    const code = document.querySelector('.vp-doc div[class*="language-"]')!;
    const sidebarLink = document.querySelector('.docs-sidebar-nav [aria-current="page"]')!;
    const headerAction = document.querySelector('.docs-topbar .site-header-actions [data-scope="icon-button"]')!;
    const readControl = (element: Element) => {
      const style = getComputedStyle(element);
      return { paddingStart: style.paddingInlineStart, paddingEnd: style.paddingInlineEnd, radius: style.borderRadius };
    };
    const readStyles = () => ({
      background: getComputedStyle(document.body).backgroundColor,
      font: getComputedStyle(document.body).fontFamily,
      headingSize: getComputedStyle(heading).fontSize,
      subheadingPadding: getComputedStyle(subheading).paddingTop,
      codeMargin: getComputedStyle(code).marginTop,
      sidebarLink: readControl(sidebarLink),
      headerAction: readControl(headerAction),
    });
    const original = readStyles();
    const layers = new Map<string, string[]>([
      ['vitepress-defaults', []],
      ['docs-theme', []],
    ]);
    // The production build combines these blocks into one CSS asset. Split the actual rules into separate sheets.
    for (const sheet of document.styleSheets) {
      if (sheet.href && new URL(sheet.href).origin !== location.origin) continue;
      const indexes: number[] = [];
      for (const [index, rule] of [...sheet.cssRules].entries()) {
        if (!(rule instanceof CSSLayerBlockRule)) continue;
        const blocks = layers.get(rule.name);
        if (!blocks) continue;
        blocks.push(rule.cssText);
        indexes.push(index);
      }
      for (const index of indexes.reverse()) sheet.deleteRule(index);
    }
    const sheets = [...layers].map(([name, blocks]) => {
      if (blocks.length === 0) throw new Error(`Missing stylesheet rules for ${name}`);
      const style = document.createElement('style');
      style.textContent = blocks.join('\n');
      return style;
    });
    document.head.append(...sheets);
    const siteLast = readStyles();
    document.head.append(...sheets.reverse());
    return { original, siteLast, defaultsLast: readStyles() };
  });
  assert.deepEqual(result.siteLast, result.original);
  assert.deepEqual(result.defaultsLast, result.original);
  assert.deepEqual(result.original, {
    background: 'rgb(253, 247, 254)',
    font: '"Google Sans Flex", sans-serif',
    headingSize: '36px',
    subheadingPadding: '18px',
    codeMargin: '20px',
    sidebarLink: { paddingStart: '16px', paddingEnd: '16px', radius: '2px' },
    headerAction: { paddingStart: '8px', paddingEnd: '8px', radius: '3px' },
  });
}

// Use the production preview to check the bundled stylesheet order.
const base = process.env.DOCS_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable',
  ignoreDefaultArgs: ['--hide-scrollbars'],
  args: ['--disable-features=OverlayScrollbar,FluentOverlayScrollbar'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.addInitScript('window.__name = (fn) => fn');
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await openFixture(page, `${base}/components/item`);
  const tableSurface = page.locator('.docs-markdown-table').first();
  const scrollport = tableSurface.locator('.docs-table-scroll');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await verifyRoundedCorners(tableSurface, scrollport, 'Markdown table', 'horizontal');
  // The outer clip can hide a square scrollbar while the table still paints over the border arc.
  await tableSurface.evaluate((el) => {
    el.style.setProperty('--md-outlined-card-container-shape', '24px');
    el.style.setProperty('--md-outlined-card-outline-width', '4px');
    el.style.setProperty('--md-outlined-card-outline-color', 'red');
  });
  const tableImage = await tableSurface.screenshot({ animations: 'disabled' });
  const cornerColors = await page.evaluate(async (image) => {
    const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + image)).blob());
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    // At 45 degrees this pixel is halfway through the 4px stroke on a 24px radius.
    const inset = Math.floor(24 - (24 - 2) / Math.SQRT2);
    return [inset, bitmap.height - 1 - inset].flatMap((y) =>
      [inset, bitmap.width - 1 - inset].map((x) => Array.from(ctx.getImageData(x, y, 1, 1).data)),
    );
  }, tableImage.toString('base64'));
  for (const color of cornerColors) assert.deepEqual(color, [255, 0, 0, 255], 'Card border visible at every corner');
  await scrollport.focus();
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(
    (el) => el && el.scrollLeft < el.scrollWidth - el.clientWidth,
    await scrollport.elementHandle(),
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openFixture(page, base);
  const search = page.getByRole('button', { name: 'Search', exact: true }).filter({ visible: true });
  assert.equal(await search.getAttribute('data-scope'), 'button');
  assert.equal(await page.locator('.docs-nav a').first().getAttribute('data-size'), 'small');
  assert.equal(await page.locator('.home-guide-grid a').count(), 4);
  const preview = page.locator('.home-preview');
  const slider = preview.getByRole('slider', { name: 'Slider' });
  await slider.press('End');
  assert.equal(await preview.locator('.sample-value').innerText(), '100');
  const panel = page.getByRole('dialog', { name: 'Customize', exact: true });
  const appearance = panel.getByRole('group', { name: 'Shared appearance' });
  const handle = preview.locator('[data-scope="slider"] [data-part="handle"]');
  const handleWidth = () => handle.evaluate((element) => getComputedStyle(element).width);
  const standardWidth = await handleWidth();
  const styles = preview.getByRole('group', { name: 'Component style', exact: true });
  const square = styles.getByRole('radio', { name: 'Square · Standard' });
  const rounded = styles.getByRole('radio', { name: 'Rounded · Expressive' });
  const minimal = styles.getByRole('radio', { name: 'Minimal · Standard' });
  assert(await square.isChecked());
  assert.equal(await preview.getAttribute('data-shape'), 'square');
  assert.equal(await appearance.isVisible(), false);
  await rounded.press('Space');
  assert.equal(await preview.getAttribute('data-shape'), 'rounded');
  assert.notEqual(await handleWidth(), standardWidth);
  await minimal.press('Space');
  assert.equal(await preview.getAttribute('data-shape'), 'minimal');
  assert.equal(await handleWidth(), standardWidth);
  const adjust = preview.getByRole('button', { name: 'Customize', exact: true });
  const heading = page.getByRole('heading', { level: 1 });
  const titleTop = () => heading.evaluate((el) => el.getBoundingClientRect().top + scrollY);
  const collapsedTop = await titleTop();
  await adjust.press('Enter');
  assert(await appearance.isVisible());
  assert.equal(await titleTop(), collapsedTop);
  await appearance.getByRole('radio', { name: 'Expressive' }).press('Space');
  assert.notEqual(await handleWidth(), standardWidth);
  assert.equal(await styles.locator('input:checked').count(), 0);
  await appearance.getByRole('radio', { name: 'Standard' }).press('Space');
  assert.equal(await handleWidth(), standardWidth);
  await panel.getByRole('tab', { name: 'Shapes', exact: true }).click();
  await panel.getByRole('radio', { name: 'Square', exact: true }).press('Space');
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  assert(await adjust.evaluate((el) => el === document.activeElement));
  assert.equal(await preview.getAttribute('data-shape'), 'square');
  assert(await square.isChecked());
  assert.equal(await preview.getByRole('progressbar').getAttribute('aria-valuenow'), '100');
  await preview.getByRole('button', { name: 'Theme color', exact: true }).click();
  const colorDialog = page.getByRole('dialog', { name: 'Theme color', exact: true });
  const hexField = colorDialog.getByRole('textbox', { name: 'Hex', exact: true });
  await hexField.fill('#42765a');
  await heading.click();
  await colorDialog.waitFor({ state: 'hidden' });
  const browse = page.getByRole('link', { name: 'Browse components', exact: true });
  await browse.click();
  assert.equal(new URL(page.url()).hash, '#components');
  const directory = page.locator('.home-component-grid a');
  const componentNames = (await directory.allTextContents()).map((name) => name.trim());
  assert.deepEqual(
    componentNames,
    componentNames.toSorted((a, b) => a.localeCompare(b, 'en')),
  );
  await directory.getByText('SliderField', { exact: true }).click();
  const sidebar = page.locator('.docs-sidebar-nav a[href^="/components/"]');
  await sidebar.first().waitFor();
  assert.deepEqual(
    (await sidebar.allTextContents()).map((name) => name.trim()),
    componentNames,
  );
  assert.equal(await page.locator('.docs-sidebar-nav [aria-current="page"]').innerText(), 'SliderField');
  const header = page.getByRole('banner');
  assert.equal(await header.getByRole('button', { name: 'Customize' }).getAttribute('data-shape'), 'square');
  await header.getByRole('button', { name: 'Customize' }).click();
  await panel.getByRole('tab', { name: 'Theme', exact: true }).click();
  await panel.getByRole('button', { name: 'Theme color', exact: true }).click();
  assert.equal((await hexField.inputValue()).toLowerCase(), '#42765a');
  await page.keyboard.press('Escape');
  await colorDialog.waitFor({ state: 'hidden' });
  await panel.getByRole('button', { name: 'Close customization' }).click();
  await openFixture(page, base);
  await assertHomeLinksLeftAligned(page);
  const searchInput = page.getByRole('searchbox');
  await search.click();
  await searchInput.waitFor();
  await searchInput.fill('Button');
  await page.locator('.VPLocalSearchBox .result').first().waitFor();
  await page.keyboard.press('Escape');
  await searchInput.waitFor({ state: 'hidden' });
  await page.keyboard.press('Control+k');
  await searchInput.waitFor();
  await page.keyboard.press('Escape');
  const defaultHeight = await search.evaluate((el) => el.getBoundingClientRect().height);
  for (const shape of ['minimal', 'sharp']) {
    await page.evaluate(
      (shape) =>
        localStorage.setItem(
          'm3-vue-docs-theme',
          JSON.stringify({
            theme: { preset: 'default', density: -2 },
            defaults: { shape },
          }),
        ),
      shape,
    );
    await page.reload();
    await page.locator(`.home-preview[data-shape="${shape}"]`).waitFor();
    await page.waitForFunction(
      (radius) => {
        const card = document.querySelector('.home-preview');
        return card && getComputedStyle(card).borderTopLeftRadius === radius;
      },
      shape === 'minimal' ? '4px' : '0px',
    );
    await page.waitForFunction(([button, radius]) => getComputedStyle(button).borderTopLeftRadius === radius, [
      await search.elementHandle(),
      shape === 'minimal' ? '3px' : '0px',
    ] as const);
    assert((await search.evaluate((el) => el.getBoundingClientRect().height)) < defaultHeight);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await assertHomeLinksLeftAligned(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await preview.getByRole('button', { name: 'Theme color', exact: true }).click();
  await hexField.waitFor();
  const colorBounds = await colorDialog.boundingBox();
  assert(colorBounds && colorBounds.x >= 0 && colorBounds.x + colorBounds.width <= 320);
  assert(colorBounds.y >= 0 && colorBounds.y + colorBounds.height <= 640);
  await page.keyboard.press('Escape');
  await colorDialog.waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await search.getAttribute('data-scope'), 'icon-button');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await search.click();
  await searchInput.waitFor();
  await page.keyboard.press('Escape');
  await openFixture(page, `${base}/getting-started`);
  await page.getByRole('button', { name: 'Toggle sidebar' }).click();
  const drawer = page.getByRole('dialog', { name: 'Sidebar' });
  await drawer.getByRole('link', { name: 'Button', exact: true }).click();
  await drawer.waitFor({ state: 'hidden' });
  await page.waitForURL(/\/components\/button(?:\.html)?$/);
  await search.click();
  await searchInput.waitFor();
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openFixture(page, `${base}/components/button`);
  const navigationTops = () =>
    page
      .locator('.docs-sidebar, .docs-outline')
      .evaluateAll((items) => items.map((el) => el.getBoundingClientRect().top));
  const initialTops = await navigationTops();
  await page.evaluate(() => window.scrollTo({ top: 200, behavior: 'instant' }));
  await page.waitForFunction(() => window.scrollY === 200);
  assert.deepEqual(await navigationTops(), initialTops, 'Scrolling the article keeps both navigation columns in place');
  const demo = page.locator('.demo-surface').first();
  await demo.waitFor();
  assert.equal(await demo.getAttribute('data-scope'), 'card');
  assert.equal(await demo.evaluate((el) => getComputedStyle(el).borderTopLeftRadius), '0px');
  assert.equal(
    await page
      .locator('.api-table .docs-table')
      .first()
      .evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
    '0px',
  );
  const propsTable = page.locator('.api-table .docs-table-scroll').first();
  await page.getByRole('button', { name: 'Collapse Props table', exact: true }).first().click();
  await propsTable.waitFor({ state: 'hidden' });
  await openFixture(page, `${base}/components/button`);
  const expandProps = page.getByRole('button', { name: 'Expand Props table', exact: true }).first();
  await expandProps.waitFor();
  assert.equal(await expandProps.getAttribute('aria-expanded'), 'false');
  assert.equal(await propsTable.isVisible(), false);
  await expandProps.click();
  await propsTable.waitFor({ state: 'visible' });

  const source = page.locator('.demo-toolbar').first().getByRole('button');
  await source.click();
  assert.equal(await source.getAttribute('aria-expanded'), 'true');
  await page.locator('.demo-source pre').first().waitFor();
  const sourceSurface = page
    .locator('.demo-surface')
    .filter({ has: page.locator('.demo-source') })
    .first();
  const sourceParts = await sourceSurface.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return ['.demo-preview', '.demo-toolbar', '.demo-source'].map((selector) => {
      const child = el.querySelector(selector)!.getBoundingClientRect();
      return { left: child.left - rect.left, right: rect.right - child.right };
    });
  });
  for (const part of sourceParts) {
    assert(Math.abs(part.left - 1) < 0.1 && Math.abs(part.right - 1) < 0.1, JSON.stringify(part));
  }
  await source.click();

  await page.getByRole('button', { name: 'Change language', exact: true }).click();
  const english = page.getByRole('menuitem', { name: 'English', exact: true });
  assert.equal(await english.getAttribute('aria-current'), 'true');
  const chinese = page.getByRole('menuitem', { name: '简体中文', exact: true });
  assert((await chinese.getAttribute('href'))?.includes('/zh-Hans/components/button'));
  await chinese.click();
  await page.waitForURL(/\/zh-Hans\/components\/button(?:\.html)?$/);
  await page.getByRole('button', { name: '切换语言', exact: true }).click();
  assert.equal(
    await page.getByRole('menuitem', { name: '简体中文', exact: true }).getAttribute('aria-current'),
    'true',
  );
  await page.keyboard.press('Escape');

  await page.evaluate(() =>
    localStorage.setItem(
      'm3-vue-docs-theme',
      JSON.stringify({
        theme: { preset: 'default' },
        defaults: { shape: 'minimal' },
      }),
    ),
  );
  await page.reload();
  await page.locator('.demo-surface[data-shape="minimal"]').first().waitFor();
  await page.locator('.search-label').click();
  await page.getByRole('searchbox').waitFor();
  assert.equal(
    await page.locator('.VPLocalSearchBox .shell').evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
    '6px',
  );
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.locator('.VPLocalSearchBox .shell').evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
    '0px',
  );
  await page.keyboard.press('Escape');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  for (const path of ['/getting-started', '/zh-Hans/getting-started']) {
    await openFixture(page, `${base}${path}`);
    const codeBlock = page.locator('.vp-doc div[class*="language-"]').first();
    const copy = codeBlock.locator('button.copy');
    for (const dark of [false, true]) {
      await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), dark);
      await copy.focus();
      const before = await copy.evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          image: style.backgroundImage,
          size: style.backgroundSize,
          radius: style.borderRadius,
          width: el.getBoundingClientRect().width,
        };
      });
      assert.notEqual(before.image, 'none');
      assert.equal(Number.parseFloat(before.size), 20);
      await copy.click();
      await codeBlock.locator('button.copy.copied').waitFor();
      const after = await copy.evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          image: style.backgroundImage,
          size: style.backgroundSize,
          radius: style.borderRadius,
          width: el.getBoundingClientRect().width,
        };
      });
      assert.notEqual(after.image, before.image);
      assert.equal(after.size, before.size);
      assert.equal(after.radius, before.radius);
      assert.equal(after.width, before.width);
      assert((await page.evaluate(() => navigator.clipboard.readText())).trim().length > 0);
      await codeBlock.locator('button.copy.copied').waitFor({ state: 'hidden' });
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: 'light' });
  await openFixture(page, `${base}/getting-started`);
  await page.locator('.vp-doc h1').waitFor();
  await assertDocsThemeOrder(page);
  for (const prefix of ['', '/zh-Hans']) {
    await openFixture(page, `${base}${prefix}/components/slider-field`);
    const sizeRow = page
      .locator('.api-table tr')
      .filter({ has: page.locator('td:first-child code', { hasText: /^size$/ }) });
    const chips = sizeRow.locator('[data-scope="chip"][data-part="root"]');
    assert.deepEqual(await chips.allTextContents().then((labels) => labels.map((label) => label.trim())), [
      'extra-small',
      'small',
      'medium',
    ]);
    const preview = page.locator('.demo-preview [data-scope="slider-field"]').first();
    for (const size of ['medium', 'small', 'extra-small']) {
      await chips.filter({ has: page.getByRole('radio', { name: size, exact: true }) }).click();
      assert.equal(await preview.getAttribute('data-size'), size);
    }
  }
  assert.deepEqual(errors, []);
  console.log('Home components, theme inheritance, responsive search and stylesheet order passed.');
} finally {
  await browser.close();
}
