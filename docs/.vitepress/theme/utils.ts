import type { DefaultTheme } from 'vitepress';

export type ThemeNavItem = {
  text: string;
  link: string;
};

export type ThemeSocialLink = {
  icon?: string;
  link: string;
};

export type ThemeOutlineLink = {
  title: string;
  link: string;
  depth: number;
  element?: HTMLHeadElement;
};

export type HeroAction = {
  theme?: 'brand' | 'alt';
  text: string;
  link: string;
};

export function normalizePath(path: string) {
  if (!path) {
    return '/';
  }

  let normalizedPath = path.replace(/\.html$/, '');

  if (normalizedPath.length > 1 && normalizedPath.endsWith('/')) {
    normalizedPath = normalizedPath.slice(0, -1);
  }

  return normalizedPath || '/';
}

export function resolveSocialLabel(link: string) {
  if (link.includes('github.com')) {
    return 'GitHub';
  }

  return 'External';
}

export function mapHeroActionVariant(actionTheme?: 'brand' | 'alt') {
  if (actionTheme === 'brand') {
    return 'filled';
  }

  if (actionTheme === 'alt') {
    return 'outlined';
  }

  return 'text';
}

export function flattenOutlineItems(
  items: Array<
    | DefaultTheme.OutlineItem
    | {
        title: string;
        link?: string;
        slug?: string;
        children?: Array<{
          title: string;
          link?: string;
          slug?: string;
          children?: unknown[];
        }>;
      }
  >,
  depth = 0,
): ThemeOutlineLink[] {
  return items.flatMap((item) => {
    const link = 'link' in item && typeof item.link === 'string' ? item.link : 'slug' in item ? `#${item.slug}` : '';
    const element =
      'element' in item && item.element instanceof HTMLElement
        ? (item.element as HTMLHeadElement)
        : link.startsWith('#')
          ? ((document.getElementById(link.slice(1)) as HTMLHeadElement | null) ?? undefined)
          : undefined;

    return [
      {
        title: item.title,
        link,
        depth,
        element,
      },
      ...flattenOutlineItems((item.children ?? []) as ThemeOutlineLink[], depth + 1),
    ];
  });
}
