import { formatBirthDateTime, parseBirthDateTime } from '@/features/profile/utils';

describe('parseBirthDateTime', () => {
  it.each([
    new Date(1994, 6, 23, 0, 5),
    new Date(1994, 6, 23, 12, 0),
    new Date(2001, 0, 1, 23, 59),
    new Date(1988, 11, 31, 9, 30),
  ])('reads back what formatBirthDateTime wrote (%s)', (date) => {
    expect(parseBirthDateTime(formatBirthDateTime(date))).toEqual(date);
  });

  it('reads 12 AM as midnight and 12 PM as noon', () => {
    expect(parseBirthDateTime('05/03/1990, 12:15 AM')?.getHours()).toBe(0);
    expect(parseBirthDateTime('05/03/1990, 12:15 PM')?.getHours()).toBe(12);
  });

  it('returns null for empty or unrecognised values', () => {
    expect(parseBirthDateTime('')).toBeNull();
    expect(parseBirthDateTime('1990-03-05T10:00')).toBeNull();
  });
});
