import customMixins from '@chillet/postcss-custom-mixins';
import customFunctions from '@yuheiy/postcss-custom-functions';
import type { Plugin } from 'postcss';
import { cssFunctions } from './scripts/css-functions.mjs';

const legacyAnchorVisible: Plugin = {
  postcssPlugin: 'legacy-anchor-visible',
  Declaration: {
    'position-visibility'(decl) {
      if (decl.value !== 'anchor-visible') return;

      const prev = decl.prev();
      if (
        prev?.type === 'decl' &&
        prev.prop === decl.prop &&
        prev.value === 'anchors-visible' &&
        prev.important === decl.important
      ) {
        return;
      }

      decl.cloneBefore({ value: 'anchors-visible' });
    },
  },
};

export default {
  plugins: [customFunctions({ functions: cssFunctions }), customMixins(), legacyAnchorVisible],
};
