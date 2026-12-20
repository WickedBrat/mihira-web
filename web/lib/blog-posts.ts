import fs from 'node:fs';
import path from 'node:path';

// Posts live one-per-file in web/content/blog/<slug>.json and are read at build
// time. To publish a post, add a file there (see web/content/blog/README.md) and
// push to master. Run `npm run validate:blog` before committing.

export type BlogContentBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'quote'; text: string; attribution?: string }
  | { type: 'list'; items: string[] }
  | { type: 'callout'; title: string; text: string }
  | { type: 'table'; columns: string[]; rows: string[][]; caption?: string };

export type RelatedFeature = { href: string; label: string };

export type BlogCategory = 'timing' | 'scripture' | 'jyotish' | 'guide' | 'story';

export type BlogPost = {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  kicker: string;
  /** Editorial bucket, used to rotate topics. Not shown on the site. */
  category: BlogCategory;
  publishedAt: string;
  /** YYYY-MM-DD of the last real content change, if any after publishing. Used for the sitemap's lastmod. */
  updatedAt?: string;
  readTime: string;
  excerpt: string;
  content: BlogContentBlock[];
  relatedFeatures: RelatedFeature[];
};

const BLOG_DIR = path.join(process.cwd(), 'content', 'blog');

function loadBlogPosts(): BlogPost[] {
  return fs
    .readdirSync(BLOG_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => {
      const post = JSON.parse(fs.readFileSync(path.join(BLOG_DIR, file), 'utf8')) as BlogPost;
      if (`${post.slug}.json` !== file) {
        throw new Error(`Blog post ${file}: slug "${post.slug}" must match the file name`);
      }
      return post;
    });
}

export const blogPosts: BlogPost[] = loadBlogPosts();

export function getSortedBlogPosts() {
  return [...blogPosts].sort(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug),
  );
}

/** Dates are calendar days, so format in UTC or US time zones show the day before. */
export function formatPostDate(isoDay: string) {
  return new Date(isoDay).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function getBlogPost(slug: string) {
  return blogPosts.find((post) => post.slug === slug);
}
