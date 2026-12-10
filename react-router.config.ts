import type { Config } from '@react-router/dev/config';
import { readdirSync } from 'node:fs';
import { PLAYGROUND_PROJECTS } from './app/playground/projects';

// One address per case study folder that has an index.mdx
const caseStudyPaths = readdirSync('case-studies', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && readdirSync(`case-studies/${entry.name}`).includes('index.mdx'))
  .map((entry) => `/portfolio/${entry.name}`);

// One address per musing folder that has an index.md
const musingPaths = readdirSync('musings', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && readdirSync(`musings/${entry.name}`).includes('index.md'))
  .map((entry) => `/musings/${entry.name}`);

// One address per Playground project
const playgroundPaths = PLAYGROUND_PROJECTS.map((slug) => `/playground/${slug}`);

export default {
  // No server: every page is built into a finished HTML file ahead of time
  ssr: false,
  // /404 is the Page not found page, for addresses without a page. /portfolio
  // is built as a redirect to / (app/routes/portfolio-redirect.tsx), and
  // /musings as one to /playground (app/routes/musings-redirect.tsx).
  prerender: [
    '/',
    '/portfolio',
    '/playground',
    '/musings',
    '/profile',
    '/profile/music',
    '/resume',
    ...caseStudyPaths,
    ...playgroundPaths,
    ...musingPaths,
    '/404',
  ],
} satisfies Config;
