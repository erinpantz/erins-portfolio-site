import type { ComponentProps } from 'react';
import { ArticleHeader, Container, Divider, Image, Link, MediaBlock, Prose, Video } from 'verity-design-system';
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
// the date) in a Container; then its banner, if it has one: a MediaBlock at
// the column's width, in a Container, with an Image (loaded right away, since
// it's at the top of the page) or a Video (which loops while on screen, and
// has its own pause button); then the body, straight into Main: Containers of
// Prose in the content column, with Divider Containers between them. Main's
// gap spaces them all. The musing comes from the address: /musings/ai-mania is
// musings/ai-mania/index.md.
//
// There's no <article> around the page: Main spaces the blocks directly
// inside it, so a wrapper would become its only block and the space between
// the header and the body would go.
export default function Musing({ params }: Route.ComponentProps) {
  const musing = musingAt(params.slug);
  if (!musing) return <NotFound />;
  const { title, date, banner, Body } = musing;
  return (
    <>
      <Container>
        <ArticleHeader heading={title} date={date} />
      </Container>
      {banner && (
        <Container>
          <MediaBlock>
            {banner.kind === 'video' ? (
              <Video src={banner.src} poster={banner.poster} alt={banner.alt} aspectRatio={banner.aspectRatio} />
            ) : (
              <Image src={banner.src} alt={banner.alt} aspectRatio={banner.aspectRatio} loading="eager" />
            )}
          </MediaBlock>
        </Container>
      )}
      <Body components={markdownComponents} />
    </>
  );
}
