import sharedConfig from '../postcss.config.mts';
import { postcssIsolateStyles } from 'vitepress';

export default {
  plugins: [
    postcssIsolateStyles({
      includeFiles: [/vp-doc\.css/, /base\.css/, /[\\/]docs[\\/]\.vitepress[\\/]theme[\\/]style\.css$/],
    }),
    ...sharedConfig.plugins,
  ],
};
