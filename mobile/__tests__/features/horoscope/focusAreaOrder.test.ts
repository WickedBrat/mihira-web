import type { DailyFocusArea } from '@core/types/dailyAlignment';
import { getTimeRangeStartMinutes, sortFocusAreasByTime } from '@/features/horoscope/focusAreaOrder';

function area(name: string, timeRange: string): DailyFocusArea {
  return { area: name, action: '', timeRange, suggestion: '', reasoning: '' };
}

describe('getTimeRangeStartMinutes', () => {
  it.each([
    ['8:12 AM – 9:41 AM', 8 * 60 + 12],
    ['12:05 PM – 1:30 PM', 12 * 60 + 5],
    ['12:10 AM – 1:00 AM', 10],
    ['4:45 PM – 6:15 PM', 16 * 60 + 45],
    ['9 p.m. – 10 p.m.', 21 * 60],
    ['11 – 12:30 PM', 11 * 60],
    ['2 – 3:30 PM', 14 * 60],
    ['18:20 – 19:00', 18 * 60 + 20],
  ])('%s starts at minute %i', (label, minutes) => {
    expect(getTimeRangeStartMinutes(label)).toBe(minutes);
  });

  it('has no start for a label without a time', () => {
    expect(getTimeRangeStartMinutes('Any time today')).toBeNull();
  });
});

describe('sortFocusAreasByTime', () => {
  it('orders the cards by when their window starts in the day', () => {
    const sorted = sortFocusAreasByTime([
      area('Career', '4:45 PM – 6:15 PM'),
      area('Health', '6:02 AM – 7:30 AM'),
      area('Relationships', '12:05 PM – 1:30 PM'),
    ]);

    expect(sorted.map((a) => a.area)).toEqual(['Health', 'Relationships', 'Career']);
  });

  it('puts "Any time today" last and keeps the original order among equal times', () => {
    const sorted = sortFocusAreasByTime([
      area('Wealth', 'Any time today'),
      area('Career', '9:00 AM – 10:00 AM'),
      area('Health', '9:00 AM – 9:45 AM'),
      area('Family', 'Any time today'),
    ]);

    expect(sorted.map((a) => a.area)).toEqual(['Career', 'Health', 'Wealth', 'Family']);
  });

  it('does not change the array it was given', () => {
    const input = [area('B', '3:00 PM – 4:00 PM'), area('A', '8:00 AM – 9:00 AM')];
    sortFocusAreasByTime(input);
    expect(input.map((a) => a.area)).toEqual(['B', 'A']);
  });
});
