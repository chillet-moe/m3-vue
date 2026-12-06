// Build-time helpers shared by the library, browser fixtures, and documentation site.
const densityHeight = (base, content, reference, padding = '2') =>
  `calc(${content} + max(${(Number(padding) * 2) / 16}rem, calc(${(Number(base) - Number(reference)) / 16}rem + var(--md-density, 0) * 0.25rem)))`;

// Typography-linked graphics use the role's font size, never inherited line-height or font metrics.
const densityGraphic = (base, role, reference, minimum = Number(base) - 4) => {
  const length = (value) =>
    role
      ? `calc(var(--md-sys-typescale-${role}-size) * ${Number(value) / Number(reference)})`
      : `${Number(value) / 16}rem`;
  return `clamp(${length(minimum)}, calc(${length(base)} + var(--md-density, 0) * 0.0625rem), ${length(Number(base) + 4)})`;
};

export const cssFunctions = {
  // Android dp to rem conversion (1dp = 1/16rem).
  '--dp': (value) => `${parseFloat(value) / 16}rem`,
  // Content plus adjustable whitespace. Floors reserve space, never shrink content.
  '--density-space': (base, minimum = '0', step = '4') =>
    `max(${Number(minimum) / 16}rem, calc(${Number(base) / 16}rem + var(--md-density, 0) * ${Number(step) / 16}rem))`,
  '--density-height': densityHeight,
  // Icon content changes more slowly than control whitespace; explicit sizes bypass this helper.
  '--density-graphic': densityGraphic,
  '--density-icon': (base, role, reference) =>
    `calc(${densityGraphic(base, role, reference, Math.max(16, Number(base) - 4))} * clamp(0.5, var(--md-icon-scale, 1), 2))`,
  // The visible surfaces in a control row share one height, including room for field text and actions.
  '--control-height': (base) => {
    const [roles, content, fontSize, standaloneIcon] = {
      32: [['label-large', 'body-medium'], 20, 14, 20],
      40: [['label-large', 'body-medium'], 20, 14, 24],
      56: [['title-medium', 'body-large'], 24, 16, 24],
      96: [['headline-small'], 32, 24, 32],
      136: [['headline-large'], 40, 32, 40],
    }[base];
    const metrics = roles.flatMap((name) => [
      `var(--md-sys-typescale-${name}-line-height)`,
      `--density-icon(${content}, ${name}, ${fontSize})`,
    ]);
    const height = densityHeight(base, `max(${metrics.join(', ')})`, content, '4');
    const floors = [height, `calc(--density-icon(${standaloneIcon}) + 0.25rem)`];
    // Chips keep label-large typography and can contain a 24dp avatar at all three field sizes.
    if (Number(base) <= 56) {
      floors.push(
        'calc(max(1.5rem, var(--md-sys-typescale-label-large-line-height), --density-icon(18, label-large, 14)) + 0.25rem)',
      );
    }
    return `max(${floors.join(', ')})`;
  },
  // Preserve the input color channels and replace its opacity.
  '--translucent': (color, opacity) => `rgba(from ${color} r g b / ${opacity})`,
};
