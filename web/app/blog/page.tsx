import type { Metadata } from 'next';
import { Fragment } from 'react';
import Link from 'next/link';
import { BlogAppCta } from '@/components/blog-app-cta';
import { BlogCover } from '@/components/blog-cover';
import { SiteNav } from '@/components/site-nav';
import { SiteFooter } from '@/components/site-footer';
import { formatPostDate, getSortedBlogPosts } from '@/lib/blog-posts';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Muhurat timings computed for US cities, and scripture-grounded essays on dharma and grief — for Indian families in America who can\'t just call home.',
  alternates: {
    canonical: '/blog',
  },
};

const linkClass =
  'group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#E8A33D]';
const titleClass =
  'font-serif text-[#F7F1E3] decoration-[#E8A33D] decoration-1 underline-offset-[6px] group-hover:underline';

export default function BlogIndexPage() {
  const [lead, ...posts] = getSortedBlogPosts();
  // After two full rows at three columns, three at two; or after the last post if there are fewer.
  const ctaAfter = Math.min(6, posts.length) - 1;

  return (
    <main className="min-h-screen bg-[#0F0C08] text-[#F2EAD9]">
      <SiteNav />

      <div className="mx-auto w-full max-w-[1160px] px-6 pb-28 pt-12 md:pt-16 lg:px-12">
        <header className="grid gap-x-12 gap-y-4 md:grid-cols-2 md:items-end">
          <h1 className="max-w-[16ch] font-serif text-[clamp(2.2rem,4.4vw,3.25rem)] leading-[1.1] text-[#F7F1E3]">
            Sacred timing for where you actually live.
          </h1>
          <p className="max-w-[34rem] text-[17px] leading-[1.6] text-[#F2EAD9]/75">
            Muhurat timings worked out for American cities, and scripture-grounded essays on duty and grief, for
            Indian families in the US without a pandit or a grandmother down the street.
          </p>
        </header>

        {lead ? (
          <Link
            href={`/blog/${lead.slug}`}
            className={`${linkClass} mt-12 grid gap-x-12 gap-y-6 md:mt-14 md:grid-cols-[3fr_2fr] md:items-center`}
          >
            <BlogCover post={lead} sizes="(min-width: 1160px) 610px, (min-width: 768px) 58vw, 100vw" priority />
            <div>
              <p className="text-[15px] text-[#E8A33D]">{lead.kicker}</p>
              <h2 className={`${titleClass} mt-2 text-[clamp(1.75rem,3vw,2.35rem)] leading-[1.18]`}>{lead.title}</h2>
              <p className="mt-4 text-[17px] leading-[1.6] text-[#F2EAD9]/75">{lead.excerpt}</p>
              <p className="mt-4 text-[15px] text-[#F2EAD9]/60">
                {formatPostDate(lead.publishedAt)}, {lead.readTime}
              </p>
            </div>
          </Link>
        ) : null}

        <div className="mt-16 grid gap-x-8 gap-y-14 border-t border-[#F2EAD9]/[0.12] pt-14 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, index) => (
            <Fragment key={post.slug}>
              <Link href={`/blog/${post.slug}`} className={linkClass}>
                <BlogCover post={post} sizes="(min-width: 1160px) 334px, (min-width: 640px) 50vw, 100vw" />
                <p className="mt-5 text-[15px] text-[#E8A33D]">{post.kicker}</p>
                <h2 className={`${titleClass} mt-1 text-[23px] leading-[1.25]`}>{post.title}</h2>
                <p className="mt-3 line-clamp-3 text-[16px] leading-[1.6] text-[#F2EAD9]/70">{post.excerpt}</p>
                <p className="mt-3 text-[15px] text-[#F2EAD9]/60">
                  {formatPostDate(post.publishedAt)}, {post.readTime}
                </p>
              </Link>
              {index === ctaAfter ? <BlogAppCta placement="blog-index" className="col-span-full" /> : null}
            </Fragment>
          ))}
        </div>
      </div>

      <SiteFooter />
    </main>
  );
}
