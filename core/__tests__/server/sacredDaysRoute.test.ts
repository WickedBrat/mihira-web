import { handleSacredDaysRequest, type SacredDaysRouteOptions } from '@core/server/routes/sacredDays';
import {
  buildSacredDayContentPrompt,
  contentForSacredDays,
  isSacredDayContent,
  normalizeSacredDayContent,
  type SacredDayContent,
  type SacredDayContentStore,
} from '@core/server/sacredDayContent';
import { listSacredDays } from '@core/vedic/sacredDays';

const DELHI = { latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' };

function text(name: string): SacredDayContent {
  return { short_description: `${name} short`, significance: `${name} significance`, mantra: 'Om Namo Bhagavate Vasudevaya', rituals: ['Fast', 'Pray'] };
}

function memoryStore(initial: Record<string, SacredDayContent> = {}) {
  const rows = new Map(Object.entries(initial));
  const puts: string[] = [];
  const store: SacredDayContentStore = {
    async get(keys) {
      return new Map(keys.filter((k) => rows.has(k)).map((k) => [k, rows.get(k)!]));
    },
    async put(key, _title, content) {
      puts.push(key);
      if (!rows.has(key)) rows.set(key, content);
    },
  };
  return { store, rows, puts };
}

function get(query: string, options: SacredDaysRouteOptions = {}, headers: Record<string, string> = {}) {
  return handleSacredDaysRequest(new Request(`http://localhost/api/wisdom/sacred-days${query}`, { headers }), {
    store: null,
    ...options,
  });
}

const NY_IP = {
  'x-vercel-ip-latitude': '40.7128',
  'x-vercel-ip-longitude': '-74.006',
  'x-vercel-ip-timezone': 'America/New_York',
  'x-vercel-ip-city': 'New%20York',
  'x-vercel-ip-country-region': 'NY',
};

describe('GET /api/wisdom/sacred-days', () => {
  it('uses coordinates the app sends', async () => {
    const res = await get('?from=2026-09-01&days=7&lat=40.7128&lng=-74.006&timeZone=America/New_York');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.location).toEqual({ label: null, timeZone: 'America/New_York', source: 'client' });
    expect(body.days.find((d: { id: string }) => d.id.startsWith('janmashtami')).date).toBe('2026-09-03');
  });

  it('falls back to the connection\'s city, like Muhurat', async () => {
    const body = await (await get('?from=2026-09-01&days=7&timeZone=America/New_York', {}, NY_IP)).json();
    expect(body.location).toEqual({ label: 'New York, NY', timeZone: 'America/New_York', source: 'ip' });
    expect(body.days.map((d: { id: string }) => d.id)).toContain('janmashtami-2026-09-03');
  });

  it('uses New Delhi when there is no location at all', async () => {
    const body = await (await get('?from=2026-09-01&days=7')).json();
    expect(body.location).toEqual({ label: 'New Delhi', timeZone: 'Asia/Kolkata', source: 'default' });
    expect(body.days.map((d: { id: string }) => d.id)).toContain('janmashtami-2026-09-04');
  });

  it('uses New Delhi beyond 60° latitude, where sunrise rules break down', async () => {
    const body = await (await get('?from=2026-09-01&days=7&lat=64.1&lng=-21.9&timeZone=Atlantic/Reykjavik')).json();
    expect(body.location.source).toBe('default');
  });

  it('returns days shaped like aksha_calendar rows', async () => {
    const { store } = memoryStore({ 'ekadashi:mokshada': text('Mokshada') });
    const body = await (await get('?from=2026-12-20&days=1', { store })).json();
    expect(body.from).toBe('2026-12-20');
    expect(body.days).toEqual([{
      id: 'ekadashi-mokshada-2026-12-20',
      title: 'Mokshada Ekadashi',
      date: '2026-12-20',
      tag: 'Ekadashi',
      kind: 'ekadashi',
      short_description: 'Mokshada short',
      significance: 'Mokshada significance',
      mantra: 'Om Namo Bhagavate Vasudevaya',
      rituals: ['Fast', 'Pray'],
      image_url: null,
    }]);
  });

  it('defaults to one day, today at the place', async () => {
    const now = () => new Date('2026-12-19T20:00:00Z'); // 20 December 01:30 in New Delhi
    const body = await (await get('', { now })).json();
    expect(body.from).toBe('2026-12-20');
    expect(body.days.map((d: { id: string }) => d.id)).toEqual(['ekadashi-mokshada-2026-12-20']);
  });

  it.each([
    ['?days=0', /days must be a whole number from 1 to 120/],
    ['?days=121', /days must be a whole number from 1 to 120/],
    ['?days=2.5', /days must be a whole number/],
    ['?from=2026-13-01', /from must be a date/],
    ['?from=2026-02-30', /from must be a date/],
    ['?from=tomorrow', /from must be a date/],
    ['?timeZone=Mars/Olympus', /timeZone must be an IANA time zone/],
  ])('rejects %s', async (query, message) => {
    const res = await get(query);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(message);
  });

  it('writes missing text once, caches it, and reuses it', async () => {
    const { store, rows, puts } = memoryStore();
    const write = jest.fn(async (day: { title: string }) => text(day.title));
    const first = await (await get('?from=2026-12-01&days=60', { store, write })).json();
    expect(write).toHaveBeenCalledTimes(5);
    expect(puts.sort()).toEqual(['ekadashi:mokshada', 'ekadashi:pausha-putrada', 'ekadashi:saphala', 'ekadashi:utpanna', 'festival:makar-sankranti']);
    expect(first.days.every((d: { significance: string | null }) => d.significance)).toBe(true);
    expect(rows.size).toBe(5);

    write.mockClear();
    await get('?from=2026-12-01&days=60', { store, write });
    expect(write).not.toHaveBeenCalled();
  });

  it('still answers when Claude fails, without the text', async () => {
    const { store, rows } = memoryStore();
    const write = jest.fn(async () => { throw new Error('overloaded'); });
    const res = await get('?from=2026-12-20&days=1', { store, write });
    expect(res.status).toBe(200);
    const [day] = (await res.json()).days;
    expect(day).toMatchObject({ id: 'ekadashi-mokshada-2026-12-20', short_description: null, significance: null, mantra: null, rituals: null });
    expect(rows.size).toBe(0);
  });

  it('stops waiting at the deadline', async () => {
    const { store } = memoryStore();
    const write = jest.fn(() => new Promise<SacredDayContent>(() => {}));
    const started = Date.now();
    const res = await get('?from=2026-12-20&days=1', { store, write, deadlineMs: 50 });
    expect(Date.now() - started).toBeLessThan(2000);
    expect((await res.json()).days[0].significance).toBeNull();
  });

  it('writes nothing without the cache (no Supabase config) or when reading it fails', async () => {
    const write = jest.fn(async () => text('x'));
    await get('?from=2026-12-01&days=60', { store: null, write });
    const failing: SacredDayContentStore = {
      get: async () => { throw new Error('down'); },
      put: async () => {},
    };
    const res = await get('?from=2026-12-01&days=60', { store: failing, write });
    expect(res.status).toBe(200);
    expect(write).not.toHaveBeenCalled();
  });
});

describe('sacred-day text', () => {
  it('writes each observance at most once per request even when it occurs twice', async () => {
    // Saphala Ekadashi falls twice in 2027 (3 Jan and 23 Dec at New Delhi).
    const days = listSacredDays('2027-01-01', 365, DELHI).filter((d) => d.contentKey === 'ekadashi:saphala');
    expect(days).toHaveLength(2);
    const { store } = memoryStore();
    const write = jest.fn(async () => text('Saphala'));
    const map = await contentForSacredDays(days, store, { write });
    expect(write).toHaveBeenCalledTimes(1);
    expect(map.get('ekadashi:saphala')).toEqual(text('Saphala'));
  });

  it('validates and tidies Claude\'s reply', () => {
    expect(isSacredDayContent({ short_description: '', significance: 'x', mantra: '', rituals: [] })).toBe(false);
    expect(isSacredDayContent({ short_description: 'x', significance: 'y', mantra: '', rituals: ['a', 2] })).toBe(false);
    expect(normalizeSacredDayContent({
      short_description: ' a ', significance: ' b ', mantra: ' c ', rituals: [' 1 ', '', '2', '3', '4', '5', '6'],
    })).toEqual({ short_description: 'a', significance: 'b', mantra: 'c', rituals: ['1', '2', '3', '4', '5'] });
  });

  it('tells Claude the observance and its month', () => {
    const prompt = buildSacredDayContentPrompt({ title: 'Mokshada Ekadashi', kind: 'ekadashi', monthLabel: 'Margashirsha Shukla Ekadashi' });
    expect(prompt).toContain('Mokshada Ekadashi');
    expect(prompt).toContain('Margashirsha Shukla Ekadashi');
    expect(buildSacredDayContentPrompt({ title: 'Makar Sankranti', kind: 'festival', monthLabel: null })).toContain('Solar');
  });
});
