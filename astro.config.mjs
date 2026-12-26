// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';

import sitemap from '@astrojs/sitemap';
import remarkFigure from './src/utils/remark-figure.mjs';
import remarkPele from './src/utils/remark-pele.mjs';
import rehypeResponsiveImages from './src/utils/rehype-responsive-images.mjs';

// https://astro.build/config
export default defineConfig({
  vite: {
    plugins: [tailwindcss()]
  },
  site: "https://ashwin.im",
  markdown: {
    remarkPlugins: [remarkFigure, remarkPele],
    rehypePlugins: [rehypeResponsiveImages]
  },
  integrations: [mdx(), sitemap()]
});