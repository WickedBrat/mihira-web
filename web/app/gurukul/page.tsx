import type { Metadata } from 'next';
import { BlogContent } from '@/components/blog-layout';
import { FeaturePage } from '@/components/feature-page';
import type { BlogContentBlock } from '@/lib/blog-posts';

const configuredAppStoreUrl = process.env.NEXT_PUBLIC_APP_STORE_URL;
const hasAppStoreUrl = Boolean(configuredAppStoreUrl);
const appStoreUrl = configuredAppStoreUrl || '#waitlist';

export const metadata: Metadata = {
  title: 'Gurukul — Short Guided Courses on the Gita, Applied to Your Week',
  description:
    'Gurukul pairs one passage from the Bhagavad Gita with a plain-English explanation and a reflection for your week. Short courses on relationships, money, leadership, food and the steady mind.',
  alternates: {
    canonical: '/gurukul',
  },
};

const content: BlogContentBlock[] = [
  { type: 'h2', text: 'One passage, one idea, one thing to try' },
  {
    type: 'p',
    text: 'Each Gurukul lesson is built around a single passage. You read the verse, get a plain-English explanation of what it means and why it matters, and finish with a reflection to carry into your week. A lesson takes about five minutes, so it fits into a commute or the time before bed.',
  },
  {
    type: 'callout',
    title: 'A lesson, for example',
    text: 'Relationships, lesson 1: “Words that do no harm” (Bhagavad Gita 17.15). The reflection: think of one conversation coming up this week. What is one true, kind thing you could say in it?',
  },
  { type: 'h2', text: 'The courses' },
  {
    type: 'table',
    columns: ['Course', 'What it covers', 'Lessons'],
    rows: [
      ['Relationships', 'Kindness that holds when people are hard', '7'],
      ['Money', 'Earning, wanting and giving with a clear mind', '6'],
      ['Leadership', 'Leading by example, for the good of all', '6'],
      ['Food', 'Eating in balance, eating as an offering', '7'],
      ['The Steady Mind', 'The person of settled wisdom. Opens once you keep a vow', '6'],
    ],
  },
  { type: 'h2', text: 'Teaching that is meant to be used' },
  {
    type: 'p',
    text: 'The scriptures were never meant to be only read. Gurukul treats each passage as advice for the life you actually have: the colleague who tests your patience, the money decision you keep putting off, the meal you eat at your desk. If a lesson raises a bigger question, you can take it straight to Ask Mihira.',
  },
  { type: 'h2', text: 'For you, and for the next generation' },
  {
    type: 'p',
    text: 'Many families far from India want their children to know these texts but have no class or teacher nearby. The lessons are written in plain English with the Sanskrit kept alongside, so they work for someone meeting the Gita for the first time and for a parent reading with a teenager.',
  },
];

export default function GurukulPage() {
  return (
    <FeaturePage
      kicker="Gurukul"
      h1="The Gita, five minutes at a time."
      intro="Short guided courses that pair one passage with what it means for your week. Read the source, understand it in plain English, and leave with something to try."
      relatedPosts={[
        { href: '/blog/dharma-vs-ambition', label: 'Duty or Ambition? What the Gita Actually Says About the Tension' },
        { href: '/ask-mihira', label: 'Ask Mihira about a passage' },
      ]}
      hasAppStoreUrl={hasAppStoreUrl}
      appStoreUrl={appStoreUrl}
    >
      <BlogContent blocks={content} />
    </FeaturePage>
  );
}
