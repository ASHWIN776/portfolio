// Renders ```mermaid code blocks to static SVG at build time using Pele (https://pele.run).
// No client-side JS ships; colours come from --pele-* CSS variables (see global.css),
// so the site's light/dark toggle restyles diagrams without re-rendering.
// Text after the lang becomes the caption:  ```mermaid Basic rule of thumb
import { render, PeleError } from 'pele';
import { fromHtml } from 'hast-util-from-html';
import { visit } from 'unist-util-visit';

export default function remarkPele(options = {}) {
  return (tree, file) => {
    let count = 0;
    const slug = String(file.path ?? 'doc')
      .split('/')
      .slice(-2, -1)[0]
      ?.replace(/[^a-z0-9-]/gi, '') || 'doc';

    visit(tree, 'code', (node, index, parent) => {
      if (node.lang !== 'mermaid' || !parent || index === undefined) return;

      let svg;
      try {
        ({ svg } = render(node.value, {
          fontFamily: 'Inter, sans-serif',
          idPrefix: `pele-${slug}-${count++}-`,
          ...options,
        }));
      } catch (error) {
        if (error instanceof PeleError) {
          const where = error.line ? ` (line ${error.line})` : '';
          file.fail(`Mermaid diagram failed to render${where}: ${error.message}`, node);
        }
        throw error;
      }

      const caption = node.meta?.trim();
      const children = fromHtml(svg, { fragment: true }).children;
      if (caption) {
        children.push({
          type: 'element',
          tagName: 'figcaption',
          properties: {},
          children: [{ type: 'text', value: caption }],
        });
      }

      parent.children[index] = {
        type: 'peleDiagram',
        data: {
          hName: 'figure',
          hProperties: { className: ['pele-diagram', 'not-prose'] },
          hChildren: children,
        },
      };
    });
  };
}
