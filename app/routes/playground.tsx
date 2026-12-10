import { ArticleItem, Section, VerticalStack } from 'verity-design-system';
import { allMusings } from '../musings';
import { PlaygroundGrid } from '../PlaygroundGrid';
import { PLAYGROUND_PROJECTS } from '../playground/projects';
import { pageMeta } from '../site';
import type { Route } from './+types/playground';
import utilities from '../utilities.module.css';

export const meta = ({ location }: Route.MetaArgs) => pageMeta('Playground', location.pathname);

interface PlaygroundCard {
  card: { heading: string; thumbnail: string };
}

// Every project's card.ts, by its folder
const cardFiles = import.meta.glob<PlaygroundCard>('../playground/*/card.ts', { eager: true });

// Each project's card, in the order of PLAYGROUND_PROJECTS. A listed project
// without a card.ts stops the build, with its name in the message, instead of
// leaving a gap on the page.
function playgroundCards() {
  return PLAYGROUND_PROJECTS.map((slug) => {
    const file = cardFiles[`../playground/${slug}/card.ts`];
    if (!file) throw new Error(`Playground project “${slug}” has no app/playground/${slug}/card.ts`);
    return { slug, href: `/playground/${slug}`, ...file.card };
  });
}

// Playground, in two wide Sections, which Main spaces:
// - Little experiments: each Playground project as a square thumbnail with its
//   title under it, linking to its page (PlaygroundGrid.tsx). The projects and
//   their order are in app/playground/projects.ts.
// - Musings: each article (app/musings.ts), newest first, as an ArticleItem in
//   a list, like the Profile page's Experience. Each title is a level 3
//   heading, under the Section's h2.
// The page's heading, “Playground” (its h1), is hidden on screen but still
// read by screen readers and search engines, as on the Portfolio page: the
// nav already shows where you are.
export default function Playground() {
  return (
    <>
      <h1 className={utilities.visuallyHidden}>Playground</h1>
      <Section heading="Little experiments" width="wide">
        <PlaygroundGrid items={playgroundCards()} />
      </Section>
      <Section heading="Musings" width="wide">
        <VerticalStack as="ul" gap="none" width="wide">
          {allMusings().map((musing) => (
            <li key={musing.slug}>
              <ArticleItem
                heading={musing.title}
                href={musing.href}
                date={musing.date}
                excerpt={musing.excerpt}
                headingLevel={3}
              />
            </li>
          ))}
        </VerticalStack>
      </Section>
    </>
  );
}
