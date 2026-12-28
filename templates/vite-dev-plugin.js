// Ready-to-copy Vite dev middleware template for Universal Website Review.
// Mounts /api/review-comments inside `vite dev` and injects the quiet overlay tag (active on ?review=1 or Alt+C).
//
// Usage in your vite.config.js:
//   import { defineConfig } from 'vite';
//   import { reviewCommentsVitePlugin } from './path/to/templates/vite-dev-plugin.js';
//   export default defineConfig({ plugins: [reviewCommentsVitePlugin()] });

import { createReviewCommentsMiddleware } from '../scripts/server.mjs';

export function reviewCommentsVitePlugin({
  dataDir = process.cwd(),
  routePrefix = '/api/review-comments',
  title = 'Web Critique Comments',
  visibleByDefault = false
} = {}) {
  const normalizedPrefix = String(routePrefix || '/api/review-comments').replace(/\/+$/, '');

  return {
    name: 'universal-website-review',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(
        createReviewCommentsMiddleware({
          dataDir,
          routePrefix: normalizedPrefix,
          title
        })
      );
    },
    transformIndexHtml() {
      const attrs = {
        src: `${normalizedPrefix}/overlay.js`,
        'data-endpoint': normalizedPrefix,
        'data-title': title,
        defer: true
      };
      if (visibleByDefault) {
        attrs['data-visible-by-default'] = 'true';
      }
      return [
        {
          tag: 'script',
          attrs,
          injectTo: 'body'
        }
      ];
    }
  };
}

export default {
  plugins: [reviewCommentsVitePlugin()]
};
