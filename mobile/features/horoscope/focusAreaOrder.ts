import type { DailyFocusArea } from '@core/types/dailyAlignment';

const TIME_PATTERN = /(\d{1,2})(?::(\d{2}))?\s*([AaPp]\.?[Mm]\.?)?/g;

function meridiemOf(value: string | undefined): 'AM' | 'PM' | undefined {
  if (!value) return undefined;
  return value.toUpperCase().replace(/\./g, '') === 'PM' ? 'PM' : 'AM';
}

/**
 * Minutes after midnight at which a focus area's window starts, read from labels such as
 * "8:12 AM – 9:41 AM" or "11 – 12:30 PM" (the start borrows the end's AM/PM, unless that would put
 * it after the end). Null when the label has no time, e.g. "Any time today".
 */
export function getTimeRangeStartMinutes(timeRange: string): number | null {
  const [start, end] = [...timeRange.matchAll(TIME_PATTERN)];
  if (!start) return null;

  const hour = Number(start[1]);
  const minute = start[2] ? Number(start[2]) : 0;
  if (hour > 23 || minute > 59) return null;

  let meridiem = meridiemOf(start[3]);
  if (!meridiem) {
    const endMeridiem = meridiemOf(end?.[3]);
    meridiem = endMeridiem === 'PM' && end && hour % 12 > Number(end[1]) % 12 ? 'AM' : endMeridiem;
  }

  let hour24 = hour;
  if (meridiem === 'AM' && hour === 12) hour24 = 0;
  if (meridiem === 'PM' && hour < 12) hour24 = hour + 12;
  return hour24 * 60 + minute;
}

/** Earliest window first; cards without a time keep their order and go last. */
export function sortFocusAreasByTime(focusAreas: DailyFocusArea[]): DailyFocusArea[] {
  return focusAreas
    .map((area, index) => ({ area, index, start: getTimeRangeStartMinutes(area.timeRange) }))
    .sort((a, b) => {
      if (a.start === null && b.start === null) return a.index - b.index;
      if (a.start === null) return 1;
      if (b.start === null) return -1;
      return a.start - b.start || a.index - b.index;
    })
    .map(({ area }) => area);
}
