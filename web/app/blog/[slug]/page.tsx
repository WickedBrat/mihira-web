import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BlogAppCta, BlogInlineCta } from '@/components/blog-app-cta';
import { BlogContent, BlogLayout } from '@/components/blog-layout';
import { BlogCover } from '@/components/blog-cover';
import { getBlogCover } from '@/lib/blog-covers';
import { blogPosts, formatPostDate, getBlogPost, getSortedBlogPosts, type BlogContentBlock } from '@/lib/blog-posts';

const siteUrl = 'https://www.getmihira.com';

// Posts are read from disk at build time; unknown slugs 404 instead of rendering on demand.
export const dynamicParams = false;

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};

  const url = `/blog/${post.slug}`;
  const cover = getBlogCover(post.slug);
  const images = cover ? { images: [cover] } : {};

  return {
    title: post.seoTitle,
    description: post.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: post.seoTitle,
      description: post.description,
      url,
      type: 'article',
      publishedTime: post.publishedAt,
      ...images,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.seoTitle,
      description: post.description,
      ...images,
    },
  };
}

/** Index of the section heading nearest 40% through, so the prompt never splits a section. */
function inlineCtaIndex(blocks: BlogContentBlock[]) {
  const target = blocks.length * 0.4;
  let best = blocks.length;
  blocks.forEach((block, i) => {
    if (block.type === 'h2' && i > 1 && Math.abs(i - target) < Math.abs(best - target)) best = i;
  });
  return best;
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const cover = getBlogCover(post.slug);
  const ctaIndex = inlineCtaIndex(post.content);
  const otherPosts = getSortedBlogPosts().filter((candidate) => candidate.slug !== post.slug).slice(0, 3);

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    ...(cover ? { image: `${siteUrl}${cover}` } : {}),
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    author: {
      '@type': 'Organization',
      name: 'Mihira',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Mihira',
    },
    mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
  };

  return (
    <>
      {/* eslint-disable-next-line react/no-danger -- static server-generated JSON-LD, not user input */}
      <script type="application/ld+json" suppressHydrationWarning>
        {JSON.stringify(articleSchema)}
      </script>

      <BlogLayout
        kicker={post.kicker}
        title={post.title}
        meta={`${formatPostDate(post.publishedAt)}, ${post.readTime}`}
        cover={cover ? <BlogCover post={post} sizes="(min-width: 1024px) 864px, 100vw" priority /> : null}
      >
        <BlogContent blocks={post.content.slice(0, ctaIndex)} />
        {ctaIndex < post.content.length ? (
          <BlogInlineCta category={post.category} placement={`blog-${post.slug}-mid`} />
        ) : null}
        <BlogContent blocks={post.content.slice(ctaIndex)} />

        <BlogAppCta category={post.category} placement={`blog-${post.slug}-end`} className="mt-6" />

        <div className="mt-4 flex flex-col gap-4">
          <span className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-[#E8A33D]">
            Keep going
          </span>
          <div className="flex flex-wrap gap-3">
            {post.relatedFeatures.map((feature) => (
              <Link
                key={feature.href}
                href={feature.href}
                className="rounded-full border border-[#E8A33D]/30 px-5 py-2.5 font-sans text-sm font-semibold text-[#F2EAD9] transition hover:border-[#E8A33D] hover:text-[#E8A33D]"
              >
                {feature.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          <span className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-[#E8A33D]">
            More from the blog
          </span>
          <div className="grid gap-x-6 gap-y-8 sm:grid-cols-3">
            {otherPosts.map((other) => (
              <Link
                key={other.slug}
                href={`/blog/${other.slug}`}
                className="group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8A33D]"
              >
                <BlogCover post={other} sizes="(min-width: 640px) 210px, 100vw" />
                <span className="mt-3 block font-serif text-[18px] leading-[1.3] text-[#F7F1E3] decoration-[#E8A33D] decoration-1 underline-offset-4 group-hover:underline">
                  {other.title}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </BlogLayout>
    </>
  );
}
