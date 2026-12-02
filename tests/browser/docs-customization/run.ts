import assert from 'node:assert/strict';
import { chromium, type Locator } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import { loadTestFonts, openFixture } from '../fonts';

// Use a production preview to exercise SSR hydration; the suite also runs against docs:dev.
const base = process.env.DOCS_URL ?? 'http://127.0.0.1:5173';
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
const browser = await chromium.launch({ ...(existsSync(chrome) ? { executablePath: chrome } : {}), headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  await page.addInitScript('window.__name = (fn) => fn');
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openFixture(page, `${base}/components/button`);
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  await page.getByRole('button', { name: 'Disable sticky preview', exact: true }).click();
  const entry = await page
    .getByRole('button', { name: 'Customize', exact: true })
    .evaluate(async (trigger: HTMLButtonElement) => {
      const popover = document.getElementById(trigger.getAttribute('aria-controls')!)!;
      const surface = popover.querySelector('[data-part="surface"]')!;
      const opening = new Promise<void>((resolve) =>
        popover.addEventListener('beforetoggle', () => resolve(), { once: true }),
      );
      trigger.click();
      await opening;
      const startHeight = surface.getBoundingClientRect().height;
      await Promise.allSettled(popover.getAnimations({ subtree: true }).map((animation) => animation.finished));
      return { startHeight, endHeight: surface.getBoundingClientRect().height };
    });
  assert(entry.startHeight > 0 && entry.startHeight < entry.endHeight, 'The customization surface scales into view');
  const panel = page.getByRole('dialog', { name: 'Customize', exact: true });
  const choosePreset = (container: Locator, name: string) =>
    container
      .locator('[data-scope="button"][data-part="root"]')
      .filter({ has: page.getByRole('radio', { name, exact: true }) })
      .click();
  await panel.waitFor();
  assert.equal(await panel.getAttribute('data-scope'), 'popover');
  assert(await panel.getByRole('radio', { name: 'Default', exact: true }).isChecked());
  const themeColor = panel.getByRole('button', { name: 'Theme color', exact: true });
  const colorDialog = page.getByRole('dialog', { name: 'Theme color', exact: true });
  const hexField = colorDialog.getByRole('textbox', { name: 'Hex', exact: true });
  await themeColor.click();
  assert(await colorDialog.evaluate((el) => el.matches(':popover-open')));
  await colorDialog.locator('[data-part="plane"]').click({ position: { x: 30, y: 20 } });
  const picked = (await hexField.inputValue()).toLowerCase();
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.getItem('m3-vue-docs-theme')!).theme.sourceColor),
    picked,
  );
  await hexField.fill('#84ceb7');
  await hexField.press('Enter');
  await page.waitForFunction(
    () => document.documentElement.style.getPropertyValue('--md-ref-palette-primary40') !== '',
  );
  assert(await colorDialog.isVisible());
  const palette = await page.evaluate(() =>
    document.documentElement.style.getPropertyValue('--md-ref-palette-primary40'),
  );
  const primaryColor = () =>
    page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--md-sys-color-primary)';
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
  const darkColor = await primaryColor();
  await page.getByRole('button', { name: 'Switch to light mode', exact: true }).click();
  assert.notEqual(await primaryColor(), darkColor);
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  // Header interactions dismiss the popover.
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  await panel.waitFor();
  await choosePreset(panel, 'Compact');
  await themeColor.click();
  assert.equal((await hexField.inputValue()).toLowerCase(), '#84ceb7');
  await page.keyboard.press('Escape');
  await colorDialog.waitFor({ state: 'hidden' });
  assert(await panel.isVisible());
  assert.equal(
    await page.evaluate(() => document.documentElement.style.getPropertyValue('--md-ref-palette-primary40')),
    palette,
  );
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--md-density') === '-2');
  assert(await panel.getByRole('radio', { name: 'Compact', exact: true }).isChecked());
  const density = panel.getByRole('spinbutton', { name: 'Density', exact: true });
  const stepButtonsFit = await density.evaluate((input) => {
    const container = input.closest('[data-part="container"]')!;
    const bounds = container.getBoundingClientRect();
    const inputEnd = input.getBoundingClientRect().right;
    return ['increment', 'decrement'].every((part) => {
      const button = container.querySelector(`[data-part="${part}"]`)!.getBoundingClientRect();
      return button.width > 0 && inputEnd <= button.left && button.right < bounds.right;
    });
  });
  assert(stepButtonsFit, 'Both step buttons fit between the input and its outline');
  const tableCellPadding = () =>
    page
      .locator('.api-table tbody td')
      .first()
      .evaluate((cell) => parseFloat(getComputedStyle(cell).paddingBlockStart));
  const compactPadding = await tableCellPadding();
  await density.press('ArrowUp');
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--md-density') === '-1');
  assert((await tableCellPadding()) > compactPadding, 'Table cells respond to density changes');
  await density.fill('');
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--md-density') === '-2');
  await density.fill('3');
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--md-density') === '3');
  assert(await panel.getByRole('radio', { name: 'Compact', exact: true }).isChecked());
  await panel.getByRole('textbox', { name: 'Field row gap', exact: true }).fill('24px');
  await panel.getByRole('textbox', { name: 'Field column gap', exact: true }).fill('12px');
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--md-field-row-gap') === '24px');
  const fieldGaps = await panel
    .locator('.customization-fields')
    .first()
    .evaluate((el) => ({ row: getComputedStyle(el).rowGap, column: getComputedStyle(el).columnGap }));
  assert.deepEqual(fieldGaps, { row: '24px', column: '12px' });
  await panel.getByRole('tab', { name: 'Typography', exact: true }).click();
  await choosePreset(panel, 'Compact');
  await page.waitForFunction(
    () =>
      getComputedStyle(document.documentElement).getPropertyValue('--md-sys-typescale-body-large-size').trim() ===
      '0.75rem',
  );
  assert(await panel.getByRole('radio', { name: 'Compact', exact: true }).isChecked());
  await panel.getByRole('textbox', { name: 'Size', exact: true }).fill('13px');
  assert.equal(await panel.getByRole('radio', { checked: true }).count(), 0);
  await panel.getByRole('tab', { name: 'Shapes', exact: true }).click();
  const shapeChoices = panel.getByRole('group', { name: 'Component shape', exact: true });
  const inheritedShape = shapeChoices.getByRole('radio', { name: 'Inherited', exact: true });
  assert(await inheritedShape.isChecked());
  const originalRadius = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--md-shape-action'),
  );
  const radius = panel.getByRole('slider', { name: 'Actions Radius', exact: true });
  const radiusBox = await radius.boundingBox();
  assert(radiusBox);
  await page.mouse.move(radiusBox.x + radiusBox.width * 0.5, radiusBox.y + radiusBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(radiusBox.x + radiusBox.width * 0.7, radiusBox.y + radiusBox.height / 2);
  await page.waitForFunction(
    (original) => getComputedStyle(document.documentElement).getPropertyValue('--md-shape-action') !== original,
    originalRadius,
  );
  await page.mouse.up();
  assert(await inheritedShape.isChecked());
  const fullSwitch = panel
    .locator('[data-scope="switch"][data-part="root"]')
    .filter({ has: page.getByRole('checkbox', { name: 'Full', exact: true }) });
  await fullSwitch.click();
  assert.equal(await panel.getByRole('checkbox', { name: 'Full', exact: true }).isChecked(), false);
  await fullSwitch.click();
  assert(await panel.getByRole('checkbox', { name: 'Full', exact: true }).isChecked());
  await page.waitForFunction(
    () => document.documentElement.style.getPropertyValue('--md-shape-indicator') === '9999px',
  );
  const minimal = shapeChoices.getByRole('radio', { name: 'Minimal', exact: true });
  await minimal.press('Space');
  assert.equal(await panel.getByRole('slider').count(), 0);
  assert.equal(await panel.getAttribute('data-shape'), 'minimal');
  assert.equal(
    await page.getByRole('button', { name: 'Customize', exact: true }).getAttribute('data-shape'),
    'minimal',
  );
  assert(await minimal.isChecked());
  assert.equal(await panel.evaluate((el) => getComputedStyle(el).getPropertyValue('--md-density').trim()), '0');
  await panel.getByRole('tab', { name: 'Components', exact: true }).click();
  const fieldLabels = panel.getByRole('combobox', { name: 'Field labels', exact: true });
  assert.equal(await fieldLabels.inputValue(), 'Inherited (external)');
  await fieldLabels.click();
  await page.getByRole('option', { name: 'floating', exact: true }).click();
  await page.getByRole('option', { name: 'floating', exact: true }).waitFor({ state: 'hidden' });
  assert.equal(await panel.locator('.customization-labeled-field > label').count(), 0);
  const smallRowPadding = await tableCellPadding();
  await panel.getByRole('combobox', { name: 'Row size', exact: true }).click();
  await page.getByRole('option', { name: 'extra-small', exact: true }).click();
  await page.getByRole('option', { name: 'extra-small', exact: true }).waitFor({ state: 'hidden' });
  assert((await tableCellPadding()) < smallRowPadding, 'Table cells inherit the selected row size');
  await panel.getByRole('combobox', { name: 'Button size', exact: true }).click();
  await page.getByRole('option', { name: 'extra-small', exact: true }).click();
  assert(await panel.isVisible(), 'Nested option popover should keep the customization open');
  const resetButton = panel.getByRole('button', { name: /Reset all$/ });
  for (const enabled of [false, true]) {
    await panel.getByRole('combobox', { name: 'Button press morph', exact: true }).click();
    await page.getByRole('option', { name: String(enabled), exact: true }).click();
    await resetButton.hover();
    await page.mouse.down();
    assert.equal((await resetButton.getAttribute('data-pressed')) === 'true', enabled);
    // Release outside the button so the preferences being tested are not reset.
    await panel.getByRole('heading', { name: 'Customize', exact: true }).hover();
    await page.mouse.up();
  }
  await panel.getByRole('tab', { name: 'Theme', exact: true }).click();
  await panel.getByRole('spinbutton', { name: 'Icon size multiplier', exact: true }).fill('1.1');
  await panel.getByRole('spinbutton', { name: 'Icon source content ratio', exact: true }).fill('0.8');
  await panel.getByRole('tab', { name: 'Code', exact: true }).click();
  const setupCode = panel.locator('.customization-code').first();
  assert((await setupCode.textContent())?.includes('presets/compact'));
  assert((await setupCode.textContent())?.includes('"size": "extra-small"'));
  assert((await setupCode.textContent())?.includes('"rowSize": "extra-small"'));
  assert((await setupCode.textContent())?.includes('"fieldLabelBehavior": "floating"'));
  assert((await setupCode.textContent())?.includes('"shape": "minimal"'));
  assert((await panel.locator('.customization-code').last().textContent())?.includes('--md-density: 3;'));
  const cssCode = await panel.locator('.customization-code').last().textContent();
  assert(cssCode?.includes(`--md-ref-palette-primary40: ${palette};`));
  assert(cssCode?.includes('--md-icon-scale: 1.1;'));
  assert(cssCode?.includes('--md-icon-content-ratio: 0.8;'));
  assert(cssCode?.includes('--md-field-row-gap: 24px;'));
  assert(cssCode?.includes('--md-field-column-gap: 12px;'));
  assert(cssCode?.includes('row-gap: var(--md-field-row-gap);'));
  assert(cssCode?.includes('column-gap: var(--md-field-column-gap);'));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await panel.getByRole('button', { name: 'Copy', exact: true }).first().click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await setupCode.textContent());
  mkdirSync('.tmp/docs-customization', { recursive: true });
  await page.screenshot({ path: '.tmp/docs-customization/code.png' });
  await panel.getByRole('tab', { name: 'Theme', exact: true }).click();
  await panel.evaluate(async (el) => {
    await Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => {})));
  });
  await page.screenshot({ path: '.tmp/docs-customization/desktop.png' });
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  assert(
    await page.getByRole('button', { name: 'Customize', exact: true }).evaluate((el) => el === document.activeElement),
  );
  await page.reload();
  await page.getByRole('button', { name: 'Switch to light mode', exact: true }).waitFor({ timeout: 5000 });
  await loadTestFonts(page);
  await page.getByRole('button', { name: 'Customize', exact: true }).waitFor();
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--md-density') === '3');
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.getItem('m3-vue-docs-theme')!).defaults.buttonSize),
    'extra-small',
  );
  assert.equal(
    await page.evaluate(() => document.documentElement.style.getPropertyValue('--md-field-row-gap')),
    '24px',
  );
  assert.equal(
    await page.evaluate(() => document.documentElement.style.getPropertyValue('--md-ref-palette-primary40')),
    palette,
  );
  await page.setViewportSize({ width: 390, height: 740 });
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  await panel.waitFor();
  await panel.getByRole('spinbutton', { name: 'Icon size multiplier', exact: true }).fill('');
  await panel.getByRole('spinbutton', { name: 'Icon source content ratio', exact: true }).fill('');
  await page.waitForFunction(() =>
    ['--md-icon-scale', '--md-icon-content-ratio'].every(
      (token) => document.documentElement.style.getPropertyValue(token) === '',
    ),
  );
  await panel.getByRole('tab', { name: 'Shapes', exact: true }).click();
  await panel.evaluate(async (el) => {
    await Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => {})));
  });
  const geometry = await panel.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const scroll = el.querySelector('.customization-scroll')!;
    return {
      left: rect.left,
      right: rect.right,
      bottom: rect.bottom,
      viewport: innerWidth,
      height: innerHeight,
      scrollWidth: scroll.scrollWidth,
      clientWidth: scroll.clientWidth,
    };
  });
  assert(
    geometry.left >= 0 && geometry.right <= geometry.viewport && geometry.bottom <= geometry.height,
    JSON.stringify(geometry),
  );
  assert.equal(geometry.scrollWidth, geometry.clientWidth);
  await page.screenshot({ path: '.tmp/docs-customization/mobile.png' });
  await panel.getByRole('tab', { name: 'Code', exact: true }).click();
  assert(await panel.locator('.customization-scroll').evaluate((el) => el.scrollWidth === el.clientWidth));
  await page.screenshot({ path: '.tmp/docs-customization/code-mobile.png', animations: 'disabled' });
  await panel.getByRole('button', { name: /Reset all$/ }).click();
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--md-density') === '0');
  assert.equal(
    await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--md-field-row-gap').trim()),
    '1rem',
  );
  assert.equal(
    await page.evaluate(() => document.documentElement.style.getPropertyValue('--md-ref-palette-primary40')),
    '',
  );
  assert.equal(await panel.locator('.customization-code').count(), 1);
  assert((await panel.locator('.customization-code').innerText()).includes('"shape": "square"'));
  assert((await panel.locator('.customization-code').textContent())?.includes('presets/default'));
  assert(await page.locator('html').evaluate((el) => el.classList.contains('dark')));
  assert.equal(await page.evaluate(() => localStorage.getItem('m3-vue-docs:sticky-preview-enabled')), 'false');
  await panel.getByRole('button', { name: 'Close customization', exact: true }).click();
  await panel.waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('button', { name: 'Switch to light mode', exact: true }).click();
  await openFixture(page, `${base}/zh-Hans/components/button`);
  await page.getByRole('button', { name: '切换到深色模式', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: '切换到浅色模式', exact: true }).click({ timeout: 5000 });
  await page.getByRole('button', { name: '切换到深色模式', exact: true }).waitFor();
  await loadTestFonts(page);
  await page.getByRole('button', { name: '自定义', exact: true }).click();
  const chinesePanel = page.getByRole('dialog', { name: '自定义', exact: true });
  await chinesePanel.getByRole('tab', { name: '排版', exact: true }).click();
  await choosePreset(chinesePanel, '紧凑');
  await chinesePanel.evaluate(async (el) => {
    await Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => {})));
  });
  await page.screenshot({ path: '.tmp/docs-customization/typography-zh.png' });
  await chinesePanel.getByRole('tab', { name: '形状', exact: true }).click();
  assert(await chinesePanel.getByRole('button', { name: '移除覆盖值: 操作', exact: true }).isVisible());
  await openFixture(page, `${base}/guides/presets`);
  const gallery = page.locator('.customization-gallery');
  await gallery.waitFor();
  let previews = 0;
  for (const category of ['Actions', 'Inputs', 'Content', 'Navigation', 'Feedback', 'Overlays']) {
    await gallery.getByRole('tab', { name: category, exact: true }).click();
    const samples = gallery.locator('.gallery-sample');
    previews += await samples.count();
    assert(await samples.evaluateAll((elements) => elements.every((el) => el.children.length > 0)));
  }
  assert(previews >= 35);
  await gallery.getByRole('button', { name: 'Open dialog', exact: true }).click();
  const exampleDialog = page.getByRole('dialog').filter({ hasText: 'Delete file?' });
  await exampleDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await gallery.getByRole('tab', { name: 'Inputs', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 740 });
  await gallery.getByRole('tablist').scrollIntoViewIfNeeded();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: '.tmp/docs-customization/gallery-mobile.png', animations: 'disabled' });
  await page.setViewportSize({ width: 1280, height: 900 });
  await gallery.getByRole('tab', { name: 'Actions', exact: true }).click();
  await gallery.getByRole('tablist').scrollIntoViewIfNeeded();
  await page.screenshot({ path: '.tmp/docs-customization/gallery-desktop.png', animations: 'disabled' });
  assert.deepEqual(errors, []);
  console.log(
    'Docs customization: standard Popover, density, typography, shapes, component defaults, persistence, nested popovers, mobile layout, dismissal and reset passed.',
  );
} finally {
  await browser.close();
}
