// Gives markdown images a srcset sized to the content column, so browsers don't download
// the full-size original. An image that opens the post is likely the largest thing on
// screen, so it loads eagerly; Astro lazy-loads the rest.
import { visit, EXIT } from 'unist-util-visit';
import { COLUMN_SIZES, COLUMN_WIDTHS } from './image-sizes.mjs';

export default function rehypeResponsiveImages() {
  return (tree) => {
    visit(tree, { type: 'element', tagName: 'img' }, (img) => {
      // Astro only optimises local images; it would leave `widths` on any other as-is.
      if (/^(https?:|data:|\/)/.test(img.properties.src ?? '')) return;
      img.properties.widths = COLUMN_WIDTHS;
      img.properties.sizes = COLUMN_SIZES;
    });

    const opener = tree.children.find((node) => node.type === 'element');
    if (opener?.tagName !== 'figure') return;
    visit(opener, { type: 'element', tagName: 'img' }, (img) => {
      img.properties.loading = 'eager';
      img.properties.fetchpriority = 'high';
      return EXIT;
    });
  };
}
