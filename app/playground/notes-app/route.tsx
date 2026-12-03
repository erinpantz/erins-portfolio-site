import { Container, Hero, MediaBlock, Section, VideoEmbed } from 'verity-design-system';
import { pageMeta } from '../../site';
import type { Route } from './+types/route';
import demoPoster from './images/demo-video-poster.avif';
import processPoster from './images/process-video-poster.avif';

export const meta = ({ location }: Route.MetaArgs) => pageMeta('Creating my own notes app', location.pathname);

// The two videos' IDs on Vimeo
const DEMO_VIDEO_ID = '1252467451';
const PROCESS_VIDEO_ID = '1252467450';

// The notes app, a Playground project: a Mac menu bar app Erin built with
// Claude in about an hour, which records a meeting, transcribes it on her
// Mac, and saves the notes to Google Drive. A wide Hero with its name (the
// page's h1) and why she made it, so its text starts at the same left edge
// as the videos below it, then two wide Sections, each with a VideoEmbed:
// the demo, then how she built it. The videos have sound and narration, so
// they're on Vimeo and load only when someone presses play, not Verity's
// Video, which is for short silent loops (decisions log, Nov 6 and Nov 11).
export default function NotesApp() {
  return (
    <>
      <Container>
        <Hero
          width="wide"
          heading="Creating my own notes app"
          intro="I pay for Claude every month, so I want it to do as much as it can. When I hit Notion’s paywall for meeting notes, I wondered if I could build my own with Claude instead. About an hour later, I had a working MVP, a Mac menu bar app that records a meeting, transcribes it on my computer, and saves the notes to Google Drive."
        />
      </Container>
      <Section heading="The demo" width="wide">
        <MediaBlock width="wide">
          <VideoEmbed
            provider="vimeo"
            videoId={DEMO_VIDEO_ID}
            title="Notes app demo"
            poster={demoPoster}
            alt="Erin on a video call, about to record it with her notes app."
          />
        </MediaBlock>
      </Section>
      <Section heading="How I built it" width="wide">
        <MediaBlock width="wide">
          <VideoEmbed
            provider="vimeo"
            videoId={PROCESS_VIDEO_ID}
            title="How I built my notes app with Claude"
            poster={processPoster}
            alt="Erin talking over a screen recording of Claude planning the notes app."
          />
        </MediaBlock>
      </Section>
    </>
  );
}
