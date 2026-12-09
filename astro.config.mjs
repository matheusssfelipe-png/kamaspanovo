// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // Domain from the brief. Each Google Business Profile links to its own spa page:
  //   Dublin 8 -> https://kamaspadublin.com/dublin-8-portobello
  //   Dublin 2 -> https://kamaspadublin.com/dublin-2-stephens-green
  site: 'https://kamaspadublin.com',

  // Clean URLs without a trailing slash, matching the links above.
  // vercel.json (cleanUrls) serves /dublin-8-portobello from dublin-8-portobello.html.
  trailingSlash: 'never',
  build: { format: 'file' },

  vite: {
    plugins: [tailwindcss()],
  },

  integrations: [sitemap()],
});
