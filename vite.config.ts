import mdx from '@mdx-js/rollup';
import { reactRouter } from '@react-router/dev/vite';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import { defineConfig } from 'vite';
import { remarkMusing } from './plugins/remarkMusing.ts';
import { remarkProseRuns } from './plugins/remarkProseRuns.ts';

export default defineConfig({
  plugins: [
    // Case studies (.mdx) and musings (.md) become React components: .mdx as
    // MDX, .md as plain Markdown (the plugin's default, format: 'detect').
    // Their frontmatter (the data between --- lines at the top) is exported
    // as `frontmatter`. remarkProseRuns runs only on case-studies/, and
    // remarkMusing only on musings/.
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter, remarkGfm, remarkProseRuns, remarkMusing],
      }),
    },
    reactRouter(),
  ],
  resolve: {
    // One copy of React. A linked Verity folder has its own React (for
    // Storybook), and two copies break components.
    dedupe: ['react', 'react-dom'],
  },
  environments: {
    ssr: {
      resolve: {
        // The dev server's packages load as on Node, as in the build. React
        // Router leaves out the "node" condition unless @react-router/node is
        // in dependencies (it's in devDependencies here, since there's no
        // server), so packages with a separate Node file got their browser
        // one: fontkit, which reads the Imperfecto font
        // (characters.server.ts), lost openSync, and every page failed.
        externalConditions: ['node'],
      },
    },
  },
});
