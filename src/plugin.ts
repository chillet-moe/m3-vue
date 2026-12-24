import type { App, Directive, Plugin } from 'vue';
import { installM3Defaults, type M3DefaultsOptions } from './defaults';
import type { DropdownTargetBinding } from '@/directives/Dropdown';
import { vContextMenu, vDropdown, vDropdownMenu } from './directives/Menu';
import { vFocusRing } from './directives/FocusRing';
import type { MenuTargetBinding } from './directives/Menu/helpers';
import type { TooltipDirective } from './directives/Tooltip/types';
import vTooltip from './directives/Tooltip/vTooltip';
import { installM3Snackbar, type M3SnackbarOptions } from '@/components/Snackbar/config';
import { installM3Locale } from '@/locales/context';
import type { M3LocaleOptions } from '@/locales/types';

export const m3VueDirectives = {
  tooltip: vTooltip,
  dropdown: vDropdown,
  dropdownMenu: vDropdownMenu,
  contextMenu: vContextMenu,
  focusRing: vFocusRing,
} as const satisfies Record<string, Directive>;

export const m3VueDirectiveNames = Object.freeze(Object.keys(m3VueDirectives) as Array<keyof typeof m3VueDirectives>);

export type M3VuePluginOptions = M3LocaleOptions &
  M3DefaultsOptions &
  M3SnackbarOptions & {
    /** Register the global directives. Component defaults are installed independently. */
    directives?: boolean;
  };

export const M3VuePlugin = {
  install(app: App, options: M3VuePluginOptions = {}) {
    if (options.directives !== false) {
      for (const name of m3VueDirectiveNames) app.directive(name, m3VueDirectives[name] as Directive);
    }

    installM3Locale(app, options);
    installM3Defaults(app, options);
    installM3Snackbar(app, options);
  },
} satisfies Plugin;

declare module 'vue' {
  export interface GlobalDirectives {
    vTooltip: TooltipDirective;
    vDropdown: Directive<HTMLElement, DropdownTargetBinding>;
    vDropdownMenu: Directive<HTMLElement, DropdownTargetBinding>;
    vContextMenu: Directive<HTMLElement, MenuTargetBinding>;
    vFocusRing: typeof vFocusRing;
  }
}
