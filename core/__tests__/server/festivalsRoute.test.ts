import { handleFestivalsRequest } from '@core/server/routes/festivals';

function get(query: string) {
  return handleFestivalsRequest(new Request(`http://localhost/api/wisdom/festivals${query}`));
}

describe('handleFestivalsRequest', () => {
  it('returns the calendar in the place\'s own time zone', async () => {
    const res = await get('?year=2026&latitude=40.7128&longitude=-74.006');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.location).toEqual({ latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York' });
    expect(body.convention).toBe('purnimanta');
    const j = body.festivals.find((f: { id: string }) => f.id === 'janmashtami');
    expect(j.date).toBe('2026-09-03');
    expect(j.window.kind).toBe('nishita');
    expect(body.ekadashis.length).toBeGreaterThanOrEqual(24);
  });

  it('honours convention=amanta', async () => {
    const body = await (await get('?year=2026&latitude=28.6139&longitude=77.209&convention=amanta')).json();
    expect(body.convention).toBe('amanta');
    expect(body.festivals.find((f: { id: string }) => f.id === 'diwali').month.name).toBe('Ashwin');
  });

  it.each([
    ['', /Missing required parameters: year, latitude, longitude/],
    ['?latitude=28.6&longitude=77.2', /Missing required parameter: year/],
    ['?year=2026&longitude=77.2', /Missing required parameter: latitude/],
    ['?year=2026&latitude=28.6', /Missing required parameter: longitude/],
    ['?year=abc&latitude=28.6&longitude=77.2', /year must be a whole number/],
    ['?year=2026.5&latitude=28.6&longitude=77.2', /year must be a whole number/],
    ['?year=2024&latitude=28.6&longitude=77.2', /between 2025 and 2030/],
    ['?year=2031&latitude=28.6&longitude=77.2', /between 2025 and 2030/],
    ['?year=2026&latitude=north&longitude=77.2', /latitude must be a number/],
    ['?year=2026&latitude=95&longitude=77.2', /latitude must be a number between -90 and 90/],
    ['?year=2026&latitude=60.5&longitude=24.9', /latitude must be between -60 and 60/],
    ['?year=2026&latitude=-61&longitude=-60', /latitude must be between -60 and 60/],
    ['?year=2026&latitude=28.6&longitude=181', /longitude must be a number between -180 and 180/],
    ['?year=2026&latitude=28.6&longitude=1e2', /longitude must be a number/],
    ['?year=2026&latitude=28.6&longitude=77.2&convention=solar', /convention must be "amanta" or "purnimanta"/],
  ])('400 for %s', async (query, message) => {
    const res = await get(query);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(message);
  });

  it('accepts latitude exactly 60', async () => {
    const res = await get('?year=2026&latitude=60&longitude=24.9');
    expect(res.status).toBe(200);
  });
});
