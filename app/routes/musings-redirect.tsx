import { redirect } from 'react-router';
import { NAV_HREFS } from '../site';

// /musings has no page of its own: the musings are listed on Playground. So
// someone who trims an article's address (/musings/ai-mania) still lands
// somewhere, this sends them to /playground. Like /portfolio
// (portfolio-redirect.tsx), the build turns the redirect into a tiny
// /musings/index.html that moves to /playground at once, on any static host.
export const loader = () => redirect(NAV_HREFS.playground, 301);

export default function MusingsRedirect() {
  return null;
}
