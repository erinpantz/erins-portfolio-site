import type { ComponentProps } from 'react';
import { ArticleHeader, Container, Divider, Link, Prose } from 'verity-design-system';
import { musingAt } from '../musings';
import { NotFound } from '../NotFound';
import { pageMeta } from '../site';
import type { Route } from './+types/musing';

// The article's title for the tab, and its excerpt for search results and
// link previews. An address with no musing is Page not found, with no og:url
// or canonical link, like the not-found route.
export const meta = ({ params, location }: Route.MetaArgs) => {
  const musing = musingAt(params.slug);
  return musing ? pageMeta(musing.title, location.pathname, musing.excerpt) : pageMeta('Page not found');
};

// A link in the article's body, which goes to another site: Verity's Link,
// opening in a new tab, so readers keep their place in the article. Link adds
// rel="noopener noreferrer" and “(opens in a new tab)” for screen readers,
// and looks the same as Prose's own links.
function BodyLink({ href, children }: ComponentProps<'a'>) {
  return (
    <Link href={href} opensInNewTab>
      {children}
    </Link>
  );
}

// What the article's body is built from, besides plain HTML. Container,
// Divider, and Prose come from plugins/remarkMusing.ts, which puts the
// Markdown in Containers of Prose, with a Divider Container for each ---
// line. `a` replaces every Markdown link with BodyLink.
const markdownComponents = { Container, Divider, Prose, a: BodyLink };

// One template for every musing: ArticleHeader (the title, the page's h1, and
// the date) in a Container, then the body, straight into Main: Containers of
// Prose in the content column, with Divider Containers between them, spaced by
// Main's gap. The musing comes from the address: /musings/ai-mania is
// musings/ai-mania/index.md.
//
// There's no <article> around the page: Main spaces the blocks directly
// inside it, so a wrapper would become its only block and the space between
// the header and the body would go.
export default function Musing({ params }: Route.ComponentProps) {
  const musing = musingAt(params.slug);
  if (!musing) return <NotFound />;
  const { title, date, Body } = musing;
  return (
    <>
      <Container>
        <ArticleHeader heading={title} date={date} />
      </Container>
      <Body components={markdownComponents} />
    </>
  );
}
