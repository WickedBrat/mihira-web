import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { FAQList } from '@/components/faq-list';
import { WaitlistInlineForm } from '@/components/waitlist-inline-form';
import { SiteNav } from '@/components/site-nav';
import { SiteFooter } from '@/components/site-footer';
import { AppStoreLink } from '@/components/app-store-link';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';
import { DIWALI_CITIES } from '@/lib/diwali';
import { SANKRANTI_DATE_LABEL, isSankrantiUpcoming, sankrantiFor } from '@/lib/sankranti';

// Re-render daily so the festival section drops off once the date has passed.
export const revalidate = 86400;

const configuredGooglePlayUrl = process.env.NEXT_PUBLIC_GOOGLE_PLAY_URL;
const waitlistHref = '#waitlist';
// The app is live on the App Store; links are built by AppStoreLink.
const hasAppStoreUrl = true;
const hasGooglePlayUrl = Boolean(configuredGooglePlayUrl);
const googlePlayUrl = configuredGooglePlayUrl || waitlistHref;
const siteUrl = 'https://www.getmihira.com';
const pageTitle = 'Mihira — Scripture-Grounded Vedic Guidance and Sacred Timing App';
const pageDescription =
  'Mihira brings the full breadth of Vedic wisdom to the real decisions of life: duty, relationships, ambition, and grief. Scripture-grounded answers, auspicious timing, and a daily practice — private, practical, and free to start.';

const shellClass = 'mx-auto w-full max-w-[1160px] px-6 lg:px-12';
const sectionClass = 'border-t border-[#F2EAD9]/[0.08] py-20 md:py-28';
const headingClass =
  'font-serif text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.15] text-[#F7F1E3] text-balance';
const bodyMutedClass = 'text-[17px] leading-[1.65] text-[#F2EAD9]/65';
const primaryButtonClass =
  'inline-flex items-center rounded-md bg-[#E8A33D] px-6 py-3.5 text-[16px] font-semibold text-[#1A130A] transition-colors hover:bg-[#F0B454] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]';

const structuredDataDescription = pageDescription;

// Spread east to west so the drift in the window is visible at a glance.
const timingCitySlugs = ['edison-nj', 'chicago-il', 'dallas-tx', 'denver-co', 'seattle-wa', 'san-jose-ca'];

const features = [
  {
    title: 'Sacred Timing',
    body: 'Tell it what you’re planning, a griha pravesh, a naming, a purchase, and it scans a date range for the best muhurat at your address, with the reasoning shown.',
    img: '/product-screenshots/sacred-timing.png',
    alt: 'Mihira Sacred Timing screen listing muhurat windows',
    href: '/muhurat-finder',
    linkLabel: 'How Sacred Timing works',
  },
  {
    title: 'Ask Mihira',
    body: 'Bring the questions that have no date: duty, grief, ambition, family. Answers cite the texts they draw on and end with one thing to do today.',
    img: '/product-screenshots/scripture-guidance.png',
    alt: 'Mihira answer to a life question, with scripture citations',
    href: '/ask-mihira',
    linkLabel: 'See an example answer',
  },
  {
    title: 'Daily Alignment',
    body: 'Three focus areas each morning, read from your birth chart and the day’s panchang. Each comes with one concrete action and the best time to do it.',
    img: '/product-screenshots/daily-alignment.png',
    alt: 'Mihira Daily Alignment morning reading',
    href: '/daily-alignment',
    linkLabel: 'Read about Daily Alignment',
  },
];

const alignmentExample = [
  {
    area: 'Work',
    window: '10:48 AM – 12:16 PM',
    action: 'Write the first two paragraphs of that overdue report before you open Slack.',
  },
  {
    area: 'Family',
    window: '6:02 – 7:30 PM',
    action: 'Call one relative in India you’ve been meaning to reach, and keep it under 15 minutes.',
  },
  {
    area: 'Health',
    window: '7:30 – 9:00 PM',
    action: 'Cook dinner at home tonight and skip the delivery apps.',
  },
];

const gurukulCourses = [
  { title: 'Relationships', body: 'Kindness that holds when people are hard.' },
  { title: 'Money', body: 'Earning, wanting and giving with a clear mind.' },
  { title: 'Leadership', body: 'Leading by example, for the good of all.' },
  { title: 'Food', body: 'Eating in balance, eating as an offering.' },
];

const pillars = [
  {
    title: 'More than the Gita',
    body: 'The Upanishads, Puranas, both epics and the saints’ commentary, cited so you can check the source yourself.',
  },
  {
    title: 'Practical, not mystical',
    body: 'No vague cosmic reassurance. Each answer ends in a clearer judgment, a better window, or a next step.',
  },
  {
    title: 'For life far from home',
    body: 'Written for families who don’t have a temple, a pandit, or an elder down the road to ask.',
  },
  {
    title: 'Private by default',
    body: 'Your questions and birth details are treated as sensitive data. No community feed, and we never sell data.',
  },
];

const quotes = [
  {
    text: 'I asked about leaving a job my parents were proud of. It didn’t tell me what to do. It gave me a steadier way to decide.',
    name: 'Ananya R.',
    role: 'Product manager, Toronto',
  },
  {
    text: 'The daily reading takes two minutes and replaces thirty minutes of doomscrolling. That trade alone is worth it.',
    name: 'Vikram S.',
    role: 'Physician, Bay Area',
  },
  {
    text: 'After my father passed, I had questions I couldn’t bring to anyone. Mihira met them with the texts, gently.',
    name: 'Priya K.',
    role: 'Founder, London',
  },
];

// Keep in step with FREE_LIMITS in core/server/usage.ts and the in-app plans screen.
const planRows = [
  { feature: 'Guidance (Ask Mihira)', free: '5 questions a month', plus: 'Unlimited' },
  { feature: 'Sacred Timing (Muhurat Finder)', free: '3 searches a month', plus: 'Unlimited' },
  { feature: 'Daily Alignment reading', free: 'Included', plus: 'Included' },
  { feature: 'Early access to new features', free: 'Not included', plus: 'Included' },
];

const faqs = [
  {
    question: 'Is this just another astrology app?',
    answer:
      'No. A horoscope tells you what the stars say. Mihira tells you what to do: three actions each morning with the best time for each, a muhurat computed for your own city, and answers from the scriptures that end in a next step.',
  },
  {
    question: 'How do you handle my private data?',
    answer:
      'Mihira stores only what is needed to operate the product, sync your account, generate guidance, and manage subscriptions. We do not sell personal data.',
  },
  {
    question: 'Do I need prior knowledge of Vedic texts or astrology?',
    answer:
      'No. Mihira translates the depth of the source traditions into clear modern language while preserving seriousness and nuance.',
  },
  {
    question: 'Can I use this for work, family, and major life decisions?',
    answer:
      'Yes. Mihira is designed for real decisions and emotionally charged moments, but it is meant to sharpen your judgment rather than act as a substitute for it.',
  },
  {
    question: 'Is Mihira available yet?',
    answer:
      'Yes — Mihira is live now on the App Store for iPhone. The Android app is coming soon; join the waitlist and we will email you when your invite is ready.',
  },
];

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  keywords: [
    'Mihira',
    'spiritual guidance app',
    'scripture guidance',
    'sacred timing',
    'Vedic lifestyle app',
    'daily alignment',
    'muhurat app',
    'decision guidance',
  ],
  alternates: {
    canonical: '/',
  },
  applicationName: 'Mihira',
  category: 'Lifestyle',
  creator: 'Mihira',
  publisher: 'Mihira',
  referrer: 'origin-when-cross-origin',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: '/',
    siteName: 'Mihira',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Mihira scripture-grounded guidance and sacred timing app',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: pageTitle,
    description: pageDescription,
    images: ['/opengraph-image'],
  },
  appleWebApp: {
    title: 'Mihira',
    capable: true,
    statusBarStyle: 'black-translucent',
  },
  formatDetection: {
    telephone: false,
  },
  appLinks: {
    web: {
      url: siteUrl,
      should_fallback: true,
    },
  },
};

function structuredData() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Mihira',
      url: siteUrl,
      email: 'founders@getmihira.com',
      sameAs: [siteUrl],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Mihira',
      url: siteUrl,
      description: structuredDataDescription,
      inLanguage: 'en-US',
      publisher: {
        '@type': 'Organization',
        name: 'Mihira',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Mihira',
      applicationCategory: 'LifestyleApplication',
      operatingSystem: [hasAppStoreUrl ? 'iOS' : null, hasGooglePlayUrl ? 'Android' : null]
        .filter(Boolean)
        .join(', ') || 'iOS, Android',
      url: siteUrl,
      description: structuredDataDescription,
      offers: {
        '@type': 'Offer',
        availability: hasAppStoreUrl || hasGooglePlayUrl ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
        price: '0',
        priceCurrency: 'USD',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  ];
}

async function getWaitlistCount() {
  const client = getSupabaseAdminClient();
  if (!client) return null;

  const { count, error } = await client
    .from('waitlist_signups')
    .select('*', { count: 'exact', head: true });

  if (error || count === null) return null;

  return count;
}

export default async function HomePage() {
  const waitlistCount = await getWaitlistCount();
  // A small count reads as "nobody is here", so only show it once it helps.
  const waitlistNote =
    waitlistCount !== null && waitlistCount >= 100 ? `${waitlistCount.toLocaleString('en-US')} people are on the Android waitlist.` : null;

  const timingRows = timingCitySlugs
    .map((slug) => DIWALI_CITIES.find((c) => c.slug === slug))
    .filter((c): c is (typeof DIWALI_CITIES)[number] => Boolean(c))
    .map((c) => ({ city: c, t: sankrantiFor(c.lat, c.lng) }));

  return (
    <main className="bg-[#0F0C08] text-[#F2EAD9]">
      {structuredData().map((schema) => (
        // eslint-disable-next-line react/no-danger -- static server-generated JSON-LD, not user input
        <script key={schema['@type']} type="application/ld+json" suppressHydrationWarning>
          {JSON.stringify(schema)}
        </script>
      ))}

      <SiteNav />

      {/* Hero */}
      <header className={`${shellClass} grid items-center gap-14 pb-20 pt-16 md:pb-28 md:pt-24 lg:grid-cols-[1.2fr_0.8fr]`}>
        <div className="flex flex-col gap-8">
          <p className="text-[15px] font-semibold uppercase tracking-[0.14em] text-[#E8A33D]">Astrology you can act on</p>
          <h1 className="max-w-[14ch] font-serif text-[clamp(2.75rem,6vw,4.5rem)] leading-[1.04] tracking-[-0.01em] text-[#F7F1E3]">
            Guidance for the decisions you don’t want answered lightly.
          </h1>
          <p className="max-w-[34rem] text-[19px] leading-[1.6] text-[#F2EAD9]/75">
            Muhurat computed for your own city, not for India. Three things to do each morning, read from your
            chart. And answers from the scriptures for the questions that have no date.
          </p>

          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <AppStoreLink className={primaryButtonClass} placement="home-hero">
                Download for iPhone
              </AppStoreLink>
              <span className="text-[15px] text-[#F2EAD9]/55">Free to start</span>
            </div>
            <div className="flex max-w-[480px] flex-col gap-2.5 border-t border-[#F2EAD9]/[0.08] pt-5">
              <p className="text-[15px] text-[#F2EAD9]/60">On Android? We’ll email you when it’s ready.</p>
              <WaitlistInlineForm source="landing_page_hero" buttonLabel="Notify me" />
            </div>
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">
          <div className="w-[280px] overflow-hidden rounded-[40px] border border-[#F2EAD9]/[0.14] bg-[#17120B] p-2">
            <Image
              alt="Mihira Sacred Timing screen listing muhurat windows"
              className="block h-auto w-full rounded-[32px]"
              src="/product-screenshots/sacred-timing.png"
              width={1179}
              height={2556}
              sizes="280px"
              priority
            />
          </div>
        </div>
      </header>

      {/* Timing is local */}
      {isSankrantiUpcoming() ? (
      <section className={`${sectionClass} bg-[#14100A]`}>
        <div className={`${shellClass} grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20`}>
          <div className="flex flex-col gap-6">
            <h2 className={headingClass}>One Makar Sankranti. A different window in every city.</h2>
            <p className={bodyMutedClass}>
              The sun enters Makara at one instant for the whole world. In India that falls after sunset, so
              Sankranti is kept on the 15th. In the US it is still morning on the 14th. These Punya Kala windows
              are computed for {SANKRANTI_DATE_LABEL}.
            </p>
            <dl className="border-l-2 border-[#E8A33D] pl-5">
              <dt className="font-serif text-[22px] text-[#F7F1E3]">
                Muhurat <span lang="sa" className="text-[#E8A33D]">मुहूर्त</span>
              </dt>
              <dd className="mt-1 text-[15px] leading-relaxed text-[#F2EAD9]/60">
                A window of time suited to a particular act, worked out from the sun, the moon and where you stand.
              </dd>
            </dl>
            <Link
              className="self-start text-[16px] font-semibold text-[#E8A33D] underline decoration-[#E8A33D]/40 underline-offset-[6px] transition-colors hover:decoration-[#E8A33D]"
              href="/blog/makar-sankranti-2027-usa"
            >
              See the times for 12 US cities
            </Link>
          </div>

          <table className="w-full border-collapse self-start text-left">
            <caption className="sr-only">Makar Sankranti Punya Kala by US city, {SANKRANTI_DATE_LABEL}</caption>
            <thead>
              <tr className="text-[14px] text-[#F2EAD9]/45">
                <th scope="col" className="pb-3 font-medium">City</th>
                <th scope="col" className="pb-3 font-medium">Punya Kala</th>
                <th scope="col" className="hidden pb-3 text-right font-medium sm:table-cell">Sankranti moment</th>
              </tr>
            </thead>
            <tbody>
              {timingRows.map(({ city, t }) => (
                <tr key={city.slug} className="border-t border-[#F2EAD9]/[0.1]">
                  <th scope="row" className="py-4 pr-4 align-baseline text-[16px] font-medium text-[#F2EAD9]/85">
                    {city.name}
                  </th>
                  <td className="py-4 pr-4 align-baseline font-serif text-[clamp(1.35rem,2.6vw,2rem)] tabular-nums leading-none text-[#F7F1E3]">
                    {t.start}
                    <span className="text-[#F2EAD9]/35"> to </span>
                    {t.end}
                    <span className="ml-2 font-sans text-[13px] text-[#F2EAD9]/40">{t.tzAbbr}</span>
                  </td>
                  <td className="hidden py-4 text-right align-baseline text-[15px] tabular-nums text-[#F2EAD9]/50 sm:table-cell">
                    {t.moment}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      ) : null}

      {/* Not a horoscope */}
      <section className={sectionClass}>
        <div className={`${shellClass} flex flex-col gap-14`}>
          <div className="flex max-w-[40rem] flex-col gap-5">
            <h2 className={headingClass}>A horoscope tells you what the stars say. Mihira tells you what to do.</h2>
            <p className={bodyMutedClass}>
              Daily Alignment reads your birth chart against today’s transits, tithi and local windows, then gives you
              three focus areas. Each has one concrete action and the best time to do it.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr]">
            <figure className="flex flex-col gap-4 rounded-2xl border border-[#F2EAD9]/[0.08] p-7">
              <figcaption className="text-[14px] font-medium text-[#F2EAD9]/45">A typical daily horoscope</figcaption>
              <blockquote className="font-serif text-[22px] italic leading-[1.45] text-[#F2EAD9]/50">
                “Mars energises your career sector today. Stay open to new opportunities and trust the universe.”
              </blockquote>
              <p className="mt-auto text-[15px] text-[#F2EAD9]/40">Nothing to do. Nothing to check.</p>
            </figure>

            <figure className="flex flex-col gap-5 rounded-2xl border border-[#E8A33D]/30 bg-[#17120B] p-7">
              <figcaption className="text-[14px] font-medium text-[#E8A33D]">Mihira Daily Alignment, example</figcaption>
              <ol className="flex flex-col divide-y divide-[#F2EAD9]/[0.08]">
                {alignmentExample.map((item, i) => (
                  <li key={item.area} className="grid grid-cols-[auto_1fr] gap-x-4 py-4 first:pt-0 last:pb-0">
                    <span className="font-serif text-[22px] leading-none text-[#E8A33D]">{i + 1}</span>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <span className="text-[14px] font-semibold uppercase tracking-[0.08em] text-[#F2EAD9]/55">
                          {item.area}
                        </span>
                        <span className="text-[14px] tabular-nums text-[#F0B454]">{item.window}</span>
                      </div>
                      <p className="text-[17px] leading-[1.5] text-[#F7F1E3]">{item.action}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </figure>
          </div>

          <Link
            className="self-start text-[16px] font-semibold text-[#E8A33D] underline decoration-[#E8A33D]/40 underline-offset-[6px] transition-colors hover:decoration-[#E8A33D]"
            href="/daily-alignment"
          >
            How Daily Alignment works
          </Link>
        </div>
      </section>

      {/* What's in the app */}
      <section id="practice" className={`${sectionClass} scroll-mt-20`}>
        <div className={`${shellClass} flex flex-col gap-16`}>
          <h2 className={`${headingClass} max-w-[22ch]`}>Three things you’ll open it for.</h2>

          <div className="grid gap-x-10 gap-y-16 md:grid-cols-3">
            {features.map((feature) => (
              <article key={feature.title} className="flex flex-col gap-5">
                <div className="h-[340px] overflow-hidden rounded-t-[28px] border border-b-0 border-[#F2EAD9]/[0.12] bg-[#17120B] px-2 pt-2">
                  <Image
                    alt={feature.alt}
                    src={feature.img}
                    className="block w-full rounded-t-[22px]"
                    width={1179}
                    height={2556}
                    sizes="(min-width: 768px) 30vw, 90vw"
                    loading="lazy"
                  />
                </div>
                <h3 className="font-serif text-[26px] leading-tight text-[#F7F1E3]">{feature.title}</h3>
                <p className="text-[16px] leading-[1.65] text-[#F2EAD9]/65">{feature.body}</p>
                <Link
                  className="mt-auto self-start text-[15px] font-semibold text-[#E8A33D] underline decoration-[#E8A33D]/40 underline-offset-[5px] transition-colors hover:decoration-[#E8A33D]"
                  href={feature.href}
                >
                  {feature.linkLabel}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Gurukul */}
      <section className={`${sectionClass} bg-[#14100A]`}>
        <div className={`${shellClass} grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20`}>
          <div className="flex flex-col gap-5">
            <h2 className={headingClass}>Gurukul: the teaching, applied.</h2>
            <p className={bodyMutedClass}>
              Short guided courses that pair one passage with what it means for your week. Read the source, get a
              plain-English explanation, and leave with something to try.
            </p>
            <Link
              className="self-start text-[16px] font-semibold text-[#E8A33D] underline decoration-[#E8A33D]/40 underline-offset-[6px] transition-colors hover:decoration-[#E8A33D]"
              href="/gurukul"
            >
              Explore Gurukul
            </Link>
          </div>
          <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {gurukulCourses.map((course) => (
              <li key={course.title} className="flex flex-col gap-2 border-t border-[#F2EAD9]/[0.12] pt-5">
                <h3 className="text-[18px] font-semibold text-[#F7F1E3]">{course.title}</h3>
                <p className="text-[16px] leading-[1.65] text-[#F2EAD9]/60">{course.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Why Mihira */}
      <section id="why" className={`${sectionClass} scroll-mt-20`}>
        <div className={`${shellClass} grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20`}>
          <div className="flex flex-col gap-5">
            <h2 className={headingClass}>Not another “Ask Krishna” chatbot.</h2>
            <p className={bodyMutedClass}>
              Gita-only apps hand you a verse and leave. Mihira is meant to be used over years, with the depth and
              privacy real questions need.
            </p>
          </div>
          <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
            {pillars.map((pillar) => (
              <div key={pillar.title} className="flex flex-col gap-2 border-t border-[#F2EAD9]/[0.12] pt-5">
                <h3 className="text-[18px] font-semibold text-[#F7F1E3]">{pillar.title}</h3>
                <p className="text-[16px] leading-[1.65] text-[#F2EAD9]/60">{pillar.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className={`${sectionClass} bg-[#14100A]`}>
        <div className={`${shellClass} grid gap-12 md:grid-cols-3`}>
          {quotes.map((quote) => (
            <figure key={quote.name} className="flex flex-col gap-5">
              <blockquote className="font-serif text-[22px] italic leading-[1.45] text-[#F2EAD9]">
                “{quote.text}”
              </blockquote>
              <figcaption className="mt-auto text-[15px] text-[#F2EAD9]/50">
                <span className="font-semibold text-[#F2EAD9]/85">{quote.name}</span>, {quote.role}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Plans */}
      <section id="plans" className={`${sectionClass} scroll-mt-20`}>
        <div className="mx-auto flex w-full max-w-[880px] flex-col gap-10 px-6">
          <div className="flex flex-col gap-4">
            <h2 className={headingClass}>Start free. Go deeper when you’re ready.</h2>
            <p className={bodyMutedClass}>
              Plus is $9.99 a month in the US, billed through your Apple ID. It renews until you cancel, which you
              can do any time in your App Store settings.
            </p>
          </div>

          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#F2EAD9]/[0.16]">
                <th scope="col" className="py-4 pr-4 text-[14px] font-medium text-[#F2EAD9]/45">
                  <span className="sr-only">Feature</span>
                </th>
                <th scope="col" className="w-[28%] py-4 pr-4 font-serif text-[24px] font-normal text-[#F2EAD9]">
                  Free
                  <span className="block font-sans text-[14px] text-[#F2EAD9]/45">$0</span>
                </th>
                <th scope="col" className="w-[28%] py-4 font-serif text-[24px] font-normal text-[#E8A33D]">
                  Plus
                  <span className="block font-sans text-[14px] text-[#F2EAD9]/45">$9.99/month</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {planRows.map((row) => (
                <tr key={row.feature} className="border-b border-[#F2EAD9]/[0.08]">
                  <th scope="row" className="py-5 pr-4 text-[16px] font-medium text-[#F2EAD9]">
                    {row.feature}
                  </th>
                  <td className="py-5 pr-4 text-[15px] text-[#F2EAD9]/60">{row.free}</td>
                  <td className="py-5 text-[15px] font-semibold text-[#F0B454]">{row.plus}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <AppStoreLink className={`${primaryButtonClass} self-start`} placement="home-plans">
            Start free on iPhone
          </AppStoreLink>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className={sectionClass}>
        <div className="mx-auto grid w-full max-w-[1160px] gap-12 px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:px-12">
          <h2 className={headingClass}>Before you trust it with a real question.</h2>
          <FAQList faqs={faqs} />
        </div>
      </section>

      {/* Final CTA */}
      <section id="waitlist" className={`${sectionClass} scroll-mt-20 bg-[#14100A]`}>
        <div className={`${shellClass} grid grid-cols-1 items-end gap-10 lg:grid-cols-2`}>
          <div className="flex flex-col gap-5">
            <h2 className="font-serif text-[clamp(2.25rem,4.4vw,3.25rem)] leading-[1.08] text-[#F7F1E3]">
              Live on iPhone. Android is next.
            </h2>
            <p className={`${bodyMutedClass} max-w-[30rem]`}>
              Android opens to the waitlist in small batches.{waitlistNote ? ` ${waitlistNote}` : ''}
            </p>
          </div>
          <div className="flex flex-col gap-5">
            <AppStoreLink className={`${primaryButtonClass} self-start`} placement="home-footer">
              Download for iPhone
            </AppStoreLink>
            <WaitlistInlineForm source="landing_page_footer" buttonLabel="Join the Android waitlist" />
            {hasGooglePlayUrl ? (
              <a className="self-start text-[15px] text-[#F2EAD9]/60 underline underline-offset-4" href={googlePlayUrl}>
                Get it on Google Play
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
