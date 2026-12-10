import type { Root, RootContent } from 'mdast';
import type { VFile } from 'vfile';

// A build step for musings (musings/<slug>/index.md), and only those: it runs
// on files in musings/ (by the file's path) and skips everything else. It does
// two things.
//
// 1. Lays out the body for Main. An article is plain Markdown at the top
//    level, so this puts each run of it in <Container><Prose>, in the content
//    column. A --- line (a thematic break) becomes <Container><Divider />
//    </Container> between two runs, the way case studies place Dividers:
//    Prose has no space rule for a Divider, so one inside it would sit right
//    against the paragraph above. Main's gap spaces the Containers.
//
// 2. Exports the first paragraph as plain text, `firstParagraph`, for the
//    excerpt (app/musings.ts cuts it). Link text stays, without its address;
//    emphasis marks like ** go; line breaks become spaces.
//
// The page passes Container, Prose, and Divider in as MDX components
// (app/routes/musing.tsx), so the file doesn't import them.

// Things in the file that aren't Markdown text, which stay out of the Prose
const NOT_MARKDOWN = new Set(['yaml', 'mdxjsEsm']);

/** Whether a file is in the musings folder, like musings/ai-mania/index.md */
const isMusing = (file: VFile) => /(^|\/)musings\//.test(file.path);

// A component element, the same shape MDX gives one written by hand
function element(name: string, children: RootContent[] = []) {
  return { type: 'mdxJsxFlowElement', name, attributes: [], children } as unknown as RootContent;
}

// Splits the top level at each --- into Containers of Prose, with a Divider
// Container in place of each ---
function layOut(tree: Root) {
  const children: RootContent[] = [];
  let run: RootContent[] = [];

  const endRun = () => {
    if (run.length > 0) children.push(element('Container', [element('Prose', run)]));
    run = [];
  };

  for (const node of tree.children) {
    if (NOT_MARKDOWN.has(node.type)) {
      children.push(node);
    } else if (node.type === 'thematicBreak') {
      endRun();
      children.push(element('Container', [element('Divider')]));
    } else {
      run.push(node);
    }
  }
  endRun();
  tree.children = children;
}

// A node's text, with no Markdown: the text of links, emphasis, and code,
// and nothing for images or HTML
function plainText(node: RootContent): string {
  if (node.type === 'text' || node.type === 'inlineCode') return node.value;
  if (node.type === 'break') return ' ';
  if ('children' in node) return node.children.map(plainText).join('');
  return '';
}

// `export const firstParagraph = '…'`, as the tree MDX builds for an export
function exportConst(name: string, value: string) {
  return {
    type: 'mdxjsEsm',
    value: '',
    data: {
      estree: {
        type: 'Program',
        sourceType: 'module',
        body: [
          {
            type: 'ExportNamedDeclaration',
            specifiers: [],
            source: null,
            declaration: {
              type: 'VariableDeclaration',
              kind: 'const',
              declarations: [
                {
                  type: 'VariableDeclarator',
                  id: { type: 'Identifier', name },
                  init: { type: 'Literal', value },
                },
              ],
            },
          },
        ],
      },
    },
  } as unknown as RootContent;
}

export function remarkMusing() {
  return (tree: Root, file: VFile) => {
    if (!isMusing(file)) return;
    const paragraph = tree.children.find((node) => node.type === 'paragraph');
    const firstParagraph = paragraph ? plainText(paragraph).replace(/\s+/g, ' ').trim() : '';
    layOut(tree);
    tree.children.push(exportConst('firstParagraph', firstParagraph));
  };
}
