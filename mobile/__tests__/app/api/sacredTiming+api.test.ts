jest.mock('@core/ai/claude', () => ({ claudeChat: jest.fn(), claudeStream: jest.fn() }));

import { GET as getCalendar } from '@/app/api/wisdom/calendar+api';
import { GET as getTiming } from '@/app/api/wisdom/timing+api';
import { claudeChat } from '@core/ai/claude';

describe('Sacred Timing API routes', () => {
  it('/api/wisdom/timing returns the day periods without calling Claude', async () => {
    const res = await getTiming(new Request('http://localhost/api/wisdom/timing?date=2026-06-21&lat=28.6139&lng=77.209&timeZone=Asia/Kolkata'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.periods.find((p: { kind: string }) => p.kind === 'rahu-kaal')).toBeTruthy();
    expect(claudeChat).not.toHaveBeenCalled();
  });

  it('/api/wisdom/calendar returns the year for the city without calling Claude', async () => {
    const res = await getCalendar(new Request('http://localhost/api/wisdom/calendar?year=2026&lat=28.6139&lng=77.209&timeZone=Asia/Kolkata'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.festivals.find((f: { id: string }) => f.id === 'diwali').sacredDayId).toBe('diwali-2026-11-08');
    expect(claudeChat).not.toHaveBeenCalled();
  });
});
