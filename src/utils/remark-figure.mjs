// Turns a paragraph that opens with an image into a <figure>. Text on the lines directly
// below the image becomes the <figcaption>, and can use any inline markdown:
//   ![Alt](./assets/x.jpg)
//   My caption with a [link](https://example.com)
import { visit } from 'unist-util-visit';

export default function remarkFigure() {
  return (tree) => {
    visit(tree, 'paragraph', (node) => {
      const [image, ...rest] = node.children;
      if (image?.type !== 'image') return;

      if (rest.length > 0) {
        // Text on the same line means the image is inline, not a figure.
        const [next] = rest;
        const startsNewLine =
          next.type === 'break' || (next.type === 'text' && /^[ \t]*\r?\n/.test(next.value));
        if (!startsNewLine || rest.some((child) => child.type === 'image')) return;

        if (next.type === 'break') rest.shift();
        else next.value = next.value.trimStart();

        node.children = [
          image,
          { type: 'paragraph', data: { hName: 'figcaption' }, children: rest },
        ];
      }

      node.data = { ...node.data, hName: 'figure' };
    });
  };
}
