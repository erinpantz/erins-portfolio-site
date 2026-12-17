import type { MDXProps } from 'mdx/types';
import type { ComponentType } from 'react';
import { isPlaygroundProject } from './playground/projects';

// Every musing (an article on the Playground page) is musings/<slug>/index.md,
// plain Markdown. Its folder name is its address: musings/ai-mania/index.md is
// /musings/ai-mania. plugins/remarkMusing.ts lays out its body and finds its
// first paragraph when the site is built.

/** The frontmatter at the top of each musing */
interface MusingFrontmatter {
  /** The article's title: its heading, and the browser tab's text */
  title?: unknown;
  /** When it was published, as YYYY-MM-DD */
  date?: unknown;
  /** Optional: the text for its excerpt, instead of the first paragraph */
  excerpt?: unknown;
  /** Optional: an image or a short video after the header (see MusingBanner) */
  banner?: unknown;
}

interface MusingFile {
  default: ComponentType<MDXProps>;
  frontmatter?: MusingFrontmatter;
  /** The body's first paragraph, as plain text (plugins/remarkMusing.ts) */
  firstParagraph: string;
  /**
   * The published URLs of the files the banner names, by field, if it names
   * any. plugins/remarkMusing.ts imports them and checks that they're there.
   */
  bannerFiles?: Partial<Record<'image' | 'video' | 'poster', string>>;
}

/** The shapes Verity's Image offers that a banner can use */
const IMAGE_RATIOS = ['16:9', '3:2', '4:3', '1:1'] as const;
/** The shapes Verity's Video offers */
const VIDEO_RATIOS = ['16:9', '3:2', '1:1'] as const;

/**
 * A musing's banner, with its files' published URLs: an image or a short
 * video, shown at the column's width between the header and the body
 */
export type MusingBanner =
  | { kind: 'image'; src: string; alt: string; aspectRatio: (typeof IMAGE_RATIOS)[number] }
  | { kind: 'video'; src: string; poster: string; alt: string; aspectRatio: (typeof VIDEO_RATIOS)[number] };

/** One musing, ready for its page and its ArticleItem */
export interface Musing {
  slug: string;
  href: string;
  title: string;
  date: string;
  excerpt: string;
  banner?: MusingBanner;
  Body: ComponentType<MDXProps>;
}

/** The longest an automatic excerpt gets before its “…” */
const EXCERPT_MAX_LENGTH = 200;

/**
 * An excerpt from a first paragraph: the whole paragraph if it's 200
 * characters or fewer. Otherwise, it's cut at the end of the last whole word
 * that fits in 200, any punctuation at the cut is removed, and one “…” is
 * added.
 */
export function excerptFrom(text: string) {
  if (text.length <= EXCERPT_MAX_LENGTH) return text;
  // One character more than fits, so a word that ends exactly at 200 is kept:
  // then the character after it is a space, and only the space is dropped.
  const fits = text.slice(0, EXCERPT_MAX_LENGTH + 1);
  const words = /\s/.test(fits) ? fits.replace(/\s+\S*$/, '') : text.slice(0, EXCERPT_MAX_LENGTH);
  return `${words.replace(/[\s.,;:!?…\-–—]+$/, '')}…`;
}

/** Whether a date is a real one written as YYYY-MM-DD, like 2026-12-10 (not 2026-02-30) */
function isRealDate(date: unknown): date is string {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

/** Whether a value is a string with more than spaces in it */
function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

// A musing's banner from its frontmatter, with the published URLs of its
// files (plugins/remarkMusing.ts imports them, and stops the build if one
// isn't there). Both an image and a video, or neither; a video with no
// poster; no alt; or a shape that kind of media doesn't offer stops the build,
// with the file in the message.
function bannerFrom(where: string, banner: unknown, urls: MusingFile['bannerFiles'] = {}): MusingBanner | undefined {
  if (banner === undefined) return undefined;
  if (typeof banner !== 'object' || banner === null) {
    throw new Error(`${where}: banner needs an image or a video, and its alt, on the lines under it.`);
  }
  const { image, video, poster, alt, aspectRatio = '16:9' } = banner as Record<string, unknown>;
  if (image === undefined && video === undefined) {
    throw new Error(`${where}: the banner needs an image or a video.`);
  }
  if (image !== undefined && video !== undefined) {
    throw new Error(`${where}: the banner has an image and a video. Keep one.`);
  }
  const fileAt = (field: 'image' | 'video' | 'poster') => {
    const url = urls[field];
    if (!url) throw new Error(`${where}: the banner's ${field} has no file.`);
    return url;
  };
  if (!isText(alt)) {
    throw new Error(`${where}: the banner needs alt: what the ${image === undefined ? 'video shows happening' : 'image shows'}.`);
  }
  if (image !== undefined) {
    if (!IMAGE_RATIOS.includes(aspectRatio as never)) {
      throw new Error(`${where}: an image banner's aspectRatio is one of ${IMAGE_RATIOS.join(', ')}, in quotes, like "16:9".`);
    }
    return { kind: 'image', src: fileAt('image'), alt, aspectRatio: aspectRatio as (typeof IMAGE_RATIOS)[number] };
  }
  if (poster === undefined) {
    throw new Error(`${where}: a video banner needs a poster, a still of its first frame at the same size.`);
  }
  if (!VIDEO_RATIOS.includes(aspectRatio as never)) {
    throw new Error(`${where}: a video banner's aspectRatio is one of ${VIDEO_RATIOS.join(', ')}, in quotes, like "16:9".`);
  }
  return {
    kind: 'video',
    src: fileAt('video'),
    poster: fileAt('poster'),
    alt,
    aspectRatio: aspectRatio as (typeof VIDEO_RATIOS)[number],
  };
}

// One musing from its file. A missing title, a date that isn't a real
// YYYY-MM-DD, no excerpt, a slug a Playground project already uses, or a
// banner that isn't right (see bannerFrom) stops the build, with the file in
// the message.
function musingFrom(slug: string, file: MusingFile): Musing {
  const where = `musings/${slug}/index.md`;
  const { title, date, excerpt, banner } = file.frontmatter ?? {};
  if (typeof title !== 'string' || !title.trim()) {
    throw new Error(`${where} needs a title in its frontmatter.`);
  }
  if (!isRealDate(date)) {
    throw new Error(`${where} needs a date in its frontmatter, as a real date written YYYY-MM-DD, like 2026-12-10.`);
  }
  if (isPlaygroundProject(slug)) {
    throw new Error(`${where}: “${slug}” is also a Playground project's slug. Give the musing's folder another name.`);
  }
  if (excerpt !== undefined && (typeof excerpt !== 'string' || !excerpt.trim())) {
    throw new Error(`${where} has an empty excerpt in its frontmatter. Write one, or remove the line to use the first paragraph.`);
  }
  const text = excerpt ?? excerptFrom(file.firstParagraph);
  if (!text) {
    throw new Error(`${where} has no paragraph for its excerpt. Add one, or an excerpt in its frontmatter.`);
  }
  return {
    slug,
    href: `/musings/${slug}`,
    title,
    date,
    excerpt: text,
    banner: bannerFrom(where, banner, file.bannerFiles),
    Body: file.default,
  };
}

const files = import.meta.glob<MusingFile>('../musings/*/index.md', { eager: true });

let checked: Musing[] | undefined;

/**
 * Every musing, newest first (by date, then by title). They're checked the
 * first time a page asks, not when this file loads: an error while a page
 * renders reaches the error page (app/root.tsx), which prints it in the build,
 * so the build's message names the file. One thrown while the site's code
 * loads shows only as a 500.
 */
export function allMusings(): Musing[] {
  checked ??= Object.entries(files)
    .map(([path, file]) => musingFrom(path.split('/').at(-2)!, file))
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  return checked;
}

/** The musing at a slug, or undefined if there's none */
export function musingAt(slug: string | undefined) {
  return allMusings().find((musing) => musing.slug === slug);
}
