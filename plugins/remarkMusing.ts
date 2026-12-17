import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Root, RootContent } from 'mdast';
import type { VFile } from 'vfile';

// A build step for musings (musings/<slug>/index.md), and only those: it runs
// on files in musings/ (by the file's path) and skips everything else. It does
// three things.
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
// 3. Imports the banner's files, if the frontmatter names any (banner's image,
//    video, and poster), and exports their published URLs as `bannerFiles`.
//    Importing each file, the way a case study's MDX imports its images, is
//    what makes the build publish it, fingerprinted, so only the files a
//    banner names are published: a glob would publish every file it matches.
//    A path that isn't in the musing's images/ or videos/ folder, or a file
//    that isn't there, stops the build, naming the musing. app/musings.ts
//    checks the rest of the banner.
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

// The banner fields that name a file
const BANNER_FILES = ['image', 'video', 'poster'] as const;

// A file path in the banner: in images/ or videos/, with no folders below that
const BANNER_PATH = /^(images|videos)\/[^/]+$/;

// The banner's file paths from the frontmatter. remark-mdx-frontmatter, which
// runs first, has already turned the YAML into `export const frontmatter =
// {…}`, so this reads the banner object out of that.
function bannerPaths(tree: Root) {
  const keyOf = (property: any) => property.key?.name ?? property.key?.value;
  for (const node of tree.children) {
    if (node.type !== 'mdxjsEsm') continue;
    for (const statement of (node.data as any)?.estree?.body ?? []) {
      const declarator = statement.declaration?.declarations?.[0];
      if (declarator?.id?.name !== 'frontmatter') continue;
      const banner = declarator.init?.properties?.find((p: any) => keyOf(p) === 'banner')?.value;
      const paths: Partial<Record<(typeof BANNER_FILES)[number], unknown>> = {};
      for (const property of banner?.properties ?? []) {
        const key = keyOf(property);
        if (BANNER_FILES.includes(key)) paths[key as (typeof BANNER_FILES)[number]] = property.value.value;
      }
      return paths;
    }
  }
  return {};
}

// `import bannerVideo from './videos/….mp4?url'` for each file, then
// `export const bannerFiles = { video: bannerVideo, … }`, as the tree MDX
// builds for them
function importBannerFiles(files: [string, string][]) {
  const local = (field: string) => `banner${field[0].toUpperCase()}${field.slice(1)}`;
  const body = [
    ...files.map(([field, path]) => ({
      type: 'ImportDeclaration',
      specifiers: [{ type: 'ImportDefaultSpecifier', local: { type: 'Identifier', name: local(field) } }],
      source: { type: 'Literal', value: `./${path}?url` },
    })),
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
            id: { type: 'Identifier', name: 'bannerFiles' },
            init: {
              type: 'ObjectExpression',
              properties: files.map(([field]) => ({
                type: 'Property',
                kind: 'init',
                method: false,
                shorthand: false,
                computed: false,
                key: { type: 'Identifier', name: field },
                value: { type: 'Identifier', name: local(field) },
              })),
            },
          },
        ],
      },
    },
  ];
  return { type: 'mdxjsEsm', value: '', data: { estree: { type: 'Program', sourceType: 'module', body } } } as unknown as RootContent;
}

// The banner's files, checked: each one a path in images/ or videos/, and there
function bannerFiles(tree: Root, file: VFile): [string, string][] {
  const where = file.path.slice(file.path.lastIndexOf('musings/'));
  const folder = dirname(file.path);
  const files: [string, string][] = [];
  for (const [field, path] of Object.entries(bannerPaths(tree))) {
    if (typeof path !== 'string' || !BANNER_PATH.test(path)) {
      throw new Error(
        `${where}: the banner's ${field} (${String(path)}) needs a path from the musing's folder, in images/ or videos/, like videos/banner.mp4.`,
      );
    }
    if (!existsSync(join(folder, path))) {
      throw new Error(`${where}: the banner's ${field}, ${path}, isn't there. Check the file's name and folder.`);
    }
    files.push([field, path]);
  }
  return files;
}

export function remarkMusing() {
  return (tree: Root, file: VFile) => {
    if (!isMusing(file)) return;
    const paragraph = tree.children.find((node) => node.type === 'paragraph');
    const firstParagraph = paragraph ? plainText(paragraph).replace(/\s+/g, ' ').trim() : '';
    const files = bannerFiles(tree, file);
    layOut(tree);
    tree.children.push(exportConst('firstParagraph', firstParagraph));
    if (files.length > 0) tree.children.push(importBannerFiles(files));
  };
}
