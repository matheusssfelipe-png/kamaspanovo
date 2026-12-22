// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

/**
 * The address in canonical links, the sitemap, robots.txt, link previews and structured data.
 * It must be the domain that really serves the site, or Google and WhatsApp follow dead links.
 * On Vercel it is the project's production domain: www.kamaspa.vip since 18 Dec 2026. Local
 * builds use the same. SITE_URL overrides it. Each Google Business Profile links to its own spa
 * page on it.
 */
const site =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://www.kamaspa.vip');

// https://astro.build/config
export default defineConfig({
  site,

  // Clean URLs without a trailing slash, matching the links above.
  // vercel.json (cleanUrls) serves /dublin-8-portobello from dublin-8-portobello.html.
  trailingSlash: 'never',
  build: { format: 'file' },

  vite: {
    plugins: [tailwindcss()],
  },

  integrations: [sitemap()],
});
