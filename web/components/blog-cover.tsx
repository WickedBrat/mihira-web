import Image from 'next/image';
import type { BlogCategory, BlogPost } from '@/lib/blog-posts';
import { getBlogCover } from '@/lib/blog-covers';

const GOLD = '#E8A33D';

/** Stable 0–1 value per slug, so drawings in one category are not all identical. */
function seed(slug: string) {
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return hash / 997;
}

// Rounded so server and client markup always match.
const at = (cx: number, cy: number, r: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  return [+(cx + r * Math.cos(a)).toFixed(1), +(cy - r * Math.sin(a)).toFixed(1)] as const;
};

/** The day from sunrise to sunset, with one window marked on it. */
function DayArc({ t }: { t: number }) {
  const start = 140 - t * 95;
  const [x1, y1] = at(300, 290, 190, start);
  const [x2, y2] = at(300, 290, 190, start - 24);
  const [sx, sy] = at(300, 290, 190, start - 12);
  return (
    <>
      <path d="M110 290A190 190 0 0 1 490 290" fill="none" stroke={GOLD} strokeOpacity=".3" strokeWidth="2" />
      <path d={`M${x1} ${y1}A190 190 0 0 1 ${x2} ${y2}`} fill="none" stroke={GOLD} strokeWidth="7" strokeLinecap="round" />
      <circle cx={sx} cy={sy} r="25" fill={GOLD} />
      <path d="M0 290H600" stroke="#F2EAD9" strokeOpacity=".3" strokeWidth="2" />
    </>
  );
}

/** Palm-leaf manuscript: long leaves, two string holes. */
function PalmLeaves() {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${i % 2 ? 8 : -6} ${112 + i * 48})`}>
          <rect x="90" width="420" height="38" rx="5" fill={GOLD} fillOpacity={0.85 - i * 0.2} />
          <path d="M112 13H215M245 13H355M385 13H488M112 25H215M245 25H355M385 25H470" stroke="#1A130A" strokeOpacity=".5" strokeWidth="3" />
          <circle cx="230" cy="19" r="5" fill="#1A130A" />
          <circle cx="370" cy="19" r="5" fill="#1A130A" />
        </g>
      ))}
    </>
  );
}

/** The 27 nakshatras as stations, with the moon at one of them. */
function Nakshatras({ t }: { t: number }) {
  const moon = Math.floor(t * 27);
  return (
    <>
      <circle cx="300" cy="200" r="130" fill="none" stroke={GOLD} strokeOpacity=".25" strokeWidth="2" />
      {Array.from({ length: 27 }, (_, i) => {
        const [x, y] = at(300, 200, 130, (i * 360) / 27);
        return i === moon ? <circle key={i} cx={x} cy={y} r="24" fill="#F7F1E3" /> : <circle key={i} cx={x} cy={y} r="4" fill={GOLD} />;
      })}
      <circle cx="300" cy="200" r="11" fill={GOLD} />
    </>
  );
}

/** Two weeks of days, one chosen. */
function ChosenDay({ t }: { t: number }) {
  const chosen = Math.floor(t * 14);
  return (
    <>
      {Array.from({ length: 14 }, (_, i) => (
        <rect
          key={i}
          x={93 + (i % 7) * 60}
          y={140 + Math.floor(i / 7) * 64}
          width="50"
          height="54"
          rx="6"
          fill={GOLD}
          fillOpacity={i === chosen ? 1 : 0.16}
        />
      ))}
    </>
  );
}

/** A lit diya. */
function Diya() {
  return (
    <>
      <path d="M300 105C338 158 342 186 328 208A35 35 0 0 1 272 208C258 186 262 158 300 105Z" fill={GOLD} />
      <path d="M180 238H420C408 292 358 312 300 312S192 292 180 238Z" fill="#8A5A22" />
      <path d="M180 238H420" stroke="#F2EAD9" strokeOpacity=".5" strokeWidth="3" />
    </>
  );
}

function Drawing({ category, slug }: { category: BlogCategory; slug: string }) {
  const t = seed(slug);
  return (
    <svg viewBox="0 0 600 400" className="h-full w-full" aria-hidden="true">
      {category === 'timing' ? <DayArc t={t} /> : null}
      {category === 'scripture' ? <PalmLeaves /> : null}
      {category === 'jyotish' ? <Nakshatras t={t} /> : null}
      {category === 'guide' ? <ChosenDay t={t} /> : null}
      {category === 'story' ? <Diya /> : null}
    </svg>
  );
}

/**
 * 3:2 cover. Uses the post's image when there is one, else a drawing for its
 * category. Decorative: it always sits beside the post's title.
 */
export function BlogCover({
  post,
  sizes,
  priority = false,
}: {
  post: Pick<BlogPost, 'slug' | 'category'>;
  sizes: string;
  priority?: boolean;
}) {
  const src = getBlogCover(post.slug);
  return (
    <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg bg-[#22190E]">
      {src ? (
        <Image src={src} alt="" fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <Drawing category={post.category} slug={post.slug} />
      )}
    </div>
  );
}
