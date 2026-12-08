// City timings for blog posts, from the same engine as the app (core/vedic).
// Never type a time into a post that did not come out of this script.
//
//   npx -y tsx scripts/blog-timings.ts calendar 2026-12-09 45   # sacred days in the next 45 days, per city
//   npx -y tsx scripts/blog-timings.ts day 2026-12-20            # sunrise, sunset and day periods, per city
//
// Output is JSON. Times are local to each city, with the UTC offset.
import { getFestivalCalendar } from '../../core/vedic/festivals';
import { dayPeriods } from '../../core/vedic/timing';
import type { Place } from '../../core/vedic/panchang';

export const BLOG_CITIES: (Place & { name: string })[] = [
  { name: 'Bay Area (San Jose)', latitude: 37.3382, longitude: -121.8863, timeZone: 'America/Los_Angeles' },
  { name: 'Los Angeles', latitude: 34.0522, longitude: -118.2437, timeZone: 'America/Los_Angeles' },
  { name: 'Seattle', latitude: 47.6062, longitude: -122.3321, timeZone: 'America/Los_Angeles' },
  { name: 'Phoenix', latitude: 33.4484, longitude: -112.074, timeZone: 'America/Phoenix' },
  { name: 'Dallas', latitude: 32.7767, longitude: -96.797, timeZone: 'America/Chicago' },
  { name: 'Houston', latitude: 29.7604, longitude: -95.3698, timeZone: 'America/Chicago' },
  { name: 'Austin', latitude: 30.2672, longitude: -97.7431, timeZone: 'America/Chicago' },
  { name: 'Chicago', latitude: 41.8781, longitude: -87.6298, timeZone: 'America/Chicago' },
  { name: 'Atlanta', latitude: 33.749, longitude: -84.388, timeZone: 'America/New_York' },
  { name: 'Washington, DC', latitude: 38.9072, longitude: -77.0369, timeZone: 'America/New_York' },
  { name: 'New York / New Jersey', latitude: 40.5187, longitude: -74.4121, timeZone: 'America/New_York' }, // Edison, NJ
  { name: 'Boston', latitude: 42.3601, longitude: -71.0589, timeZone: 'America/New_York' },
  { name: 'New Delhi (reference)', latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' },
];

const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

const [mode, date, arg] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || (mode !== 'calendar' && mode !== 'day')) {
  console.error('usage: blog-timings.ts calendar <YYYY-MM-DD> [days=45] | day <YYYY-MM-DD>');
  process.exit(1);
}

if (mode === 'calendar') {
  const to = addDays(date, Number(arg ?? 45));
  const years = [...new Set([Number(date.slice(0, 4)), Number(to.slice(0, 4))])];
  const inRange = (d: string) => d >= date && d <= to;
  const out = BLOG_CITIES.map((city) => {
    const cals = years.map((y) => getFestivalCalendar(y, city));
    return {
      city: city.name,
      timeZone: city.timeZone,
      festivals: cals.flatMap((c) => c.festivals).filter((f) => inRange(f.date)),
      ekadashis: cals.flatMap((c) => c.ekadashis).filter((e) => inRange(e.date)),
      moonDays: cals.flatMap((c) => c.moonDays).filter((m) => inRange(m.date) || inRange(m.vratDate)),
    };
  });
  console.log(JSON.stringify(out, null, 2));
} else {
  console.log(JSON.stringify(BLOG_CITIES.map((city) => ({ city: city.name, ...dayPeriods(date, city) })), null, 2));
}
