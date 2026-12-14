import type { MetadataRoute } from 'next';
import { blogPosts } from '@/lib/blog-posts';
import { DIWALI_CITIES } from '@/lib/diwali';

const siteUrl = 'https://www.getmihira.com';

/**
 * lastModified is the date a page's content last changed, not the build time:
 * search engines stop trusting lastmod when every page claims to be new on
 * every deploy. When you change what a page says, update its date here.
 * Blog posts use `updatedAt` from their JSON when set, else `publishedAt`.
 *
 * Not listed on purpose: /get and /app (redirects to the stores and the app).
 */
const CONTENT_UPDATED = {
  home: '2026-12-02',
  muhuratFinder: '2026-07-11',
  dailyAlignment: '2026-12-02',
  gurukul: '2026-12-02',
  askMihira: '2026-07-11',
  gita: '2026-11-21',
  festivalCalendar: '2026-10-10',
  // Diwali 2026 (8 Nov) has passed: these pages stay up but carry low priority.
  diwali: '2026-11-21',
  lakshmiPuja: '2026-11-21',
  about: '2026-07-11',
  privacy: '2026-11-21',
  terms: '2026-11-21',
} as const;

const date = (isoDay: string) => new Date(`${isoDay}T00:00:00Z`);

const postDate = (post: (typeof blogPosts)[number]) => post.updatedAt ?? post.publishedAt;

export default function sitemap(): MetadataRoute.Sitemap {
  const newestPost = blogPosts.map(postDate).sort().at(-1) ?? CONTENT_UPDATED.home;

  return [
    { url: siteUrl, lastModified: date(CONTENT_UPDATED.home), changeFrequency: 'weekly', priority: 1 },

    // Features
    { url: `${siteUrl}/muhurat-finder`, lastModified: date(CONTENT_UPDATED.muhuratFinder), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/daily-alignment`, lastModified: date(CONTENT_UPDATED.dailyAlignment), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/gurukul`, lastModified: date(CONTENT_UPDATED.gurukul), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/ask-mihira`, lastModified: date(CONTENT_UPDATED.askMihira), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/gita`, lastModified: date(CONTENT_UPDATED.gita), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/diwali/calendar`, lastModified: date(CONTENT_UPDATED.festivalCalendar), changeFrequency: 'monthly', priority: 0.7 },

    // Blog
    { url: `${siteUrl}/blog`, lastModified: date(newestPost), changeFrequency: 'weekly', priority: 0.7 },
    ...blogPosts.map((post) => ({
      url: `${siteUrl}/blog/${post.slug}`,
      lastModified: date(postDate(post)),
      changeFrequency: 'yearly' as const,
      priority: 0.6,
    })),

    // Diwali 2026: past, kept for links and next year's searches
    { url: `${siteUrl}/diwali`, lastModified: date(CONTENT_UPDATED.diwali), changeFrequency: 'yearly', priority: 0.4 },
    ...DIWALI_CITIES.map((c) => ({
      url: `${siteUrl}/diwali/${c.slug}`,
      lastModified: date(CONTENT_UPDATED.diwali),
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    })),
    { url: `${siteUrl}/lakshmi-puja`, lastModified: date(CONTENT_UPDATED.lakshmiPuja), changeFrequency: 'yearly', priority: 0.3 },

    // Company
    { url: `${siteUrl}/about`, lastModified: date(CONTENT_UPDATED.about), changeFrequency: 'yearly', priority: 0.4 },
    { url: `${siteUrl}/privacy`, lastModified: date(CONTENT_UPDATED.privacy), changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/terms`, lastModified: date(CONTENT_UPDATED.terms), changeFrequency: 'yearly', priority: 0.3 },
  ];
}
