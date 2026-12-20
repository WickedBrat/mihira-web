import Link from 'next/link';
import { AppStoreLink } from '@/components/app-store-link';
import type { BlogCategory } from '@/lib/blog-posts';

const buttonClass =
  'inline-flex shrink-0 items-center justify-center rounded-md bg-[#E8A33D] px-6 py-3 text-[17px] font-semibold text-[#1A130A] transition-colors hover:bg-[#F0B454] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]';

const TIMING = {
  heading: 'Get the times for your own city.',
  body: 'Mihira works out the tithi and the good windows from your local sunrise and sunset, so you never have to convert from India time.',
  short: 'See each day’s tithi and timings for your own city.',
};
const SCRIPTURE = {
  heading: 'Bring your own question.',
  body: 'Tell Ask Mihira what you are weighing, about work, family or grief, and get guidance grounded in the scriptures.',
  short: 'Facing something like this? Ask Mihira answers from the scriptures.',
};

const COPY: Record<BlogCategory, typeof TIMING> = {
  timing: TIMING,
  jyotish: TIMING,
  guide: {
    heading: 'Try it with your own date.',
    body: 'Tell Mihira what you are planning and where you live, and it finds the windows worth planning around.',
    short: 'Follow along in the app with your own city and dates.',
  },
  scripture: SCRIPTURE,
  story: {
    heading: 'Ask what the story means for you.',
    body: 'Ask Mihira about a character, a verse or a choice you are facing, and get guidance grounded in the scriptures.',
    short: 'Have a question about this story? Ask Mihira.',
  },
};

/** One-line prompt, placed part-way through a post. */
export function BlogInlineCta({ category, placement }: { category: BlogCategory; placement: string }) {
  return (
    <aside className="my-3 flex flex-col gap-3 border-y border-[#E8A33D]/30 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
      <p className="font-serif text-[20px] leading-[1.35] text-[#F7F1E3]">{COPY[category].short}</p>
      <AppStoreLink
        placement={placement}
        className="shrink-0 text-[17px] font-semibold text-[#E8A33D] underline underline-offset-4 hover:text-[#F0B454]"
      >
        Get the iPhone app
      </AppStoreLink>
    </aside>
  );
}

/** Full call to action: end of a post, and the blog index (no category). */
export function BlogAppCta({
  category,
  placement,
  className = '',
}: {
  category?: BlogCategory;
  placement: string;
  className?: string;
}) {
  const { heading, body } = category
    ? COPY[category]
    : {
        heading: 'All of this, worked out for your city.',
        body: 'Mihira gives you each day’s tithi and timing for where you live, and scripture-grounded guidance when you have a harder question.',
      };
  return (
    <aside className={`rounded-lg bg-[#2B1F10] p-7 md:p-10 ${className}`}>
      <h2 className="font-serif text-[clamp(1.6rem,3vw,2.1rem)] leading-[1.2] text-[#F7F1E3]">{heading}</h2>
      <p className="mt-3 max-w-[38rem] text-[17px] leading-[1.6] text-[#F2EAD9]/80">{body}</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <AppStoreLink placement={placement} className={buttonClass}>
          Download for iPhone
        </AppStoreLink>
        <span className="text-[15px] text-[#F2EAD9]/70">
          Free to start. On Android?{' '}
          <Link href="/get" className="underline underline-offset-4 hover:text-[#E8A33D]">
            Join the waitlist
          </Link>
        </span>
      </div>
    </aside>
  );
}
