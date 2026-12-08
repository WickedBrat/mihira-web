import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ThemeProvider } from '@/lib/theme-context';
import { CalendarSegment } from '@/features/muhurat/calendar/CalendarSegment';
import { fetchSacredCalendar } from '@/features/muhurat/calendar/timingClient';
import { CALENDAR_2026 } from '@/features/muhurat/calendar/__fixtures__/sacredTiming';
import { POPULAR_PLACES, resetTimingPlaceForTests, setTimingPlace } from '@/features/muhurat/place/timingPlace';
import { personalMonth, type BirthMoon } from '@core/vedic/personalDay';
import type { SavedMuhurat } from '@core/types/muhurat';

jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/haptics', () => ({ hapticLight: jest.fn() }));
jest.mock('@/components/ui/ConstellationLoader', () => ({ ConstellationLoader: () => null }));
jest.mock('@/features/muhurat/calendar/timingClient', () => ({
  fetchSacredCalendar: jest.fn(),
  getRememberedCalendar: jest.fn(async () => null),
}));

// Rohini, Taurus.
const BIRTH: BirthMoon = { nakshatra: 3, sign: 1 };
let mockBirthState: { birth: BirthMoon | null; missing: boolean } = { birth: null, missing: false };
jest.mock('@/features/muhurat/personal/useBirthMoon', () => ({ useBirthMoon: () => mockBirthState }));

const mockFetch = fetchSacredCalendar as jest.MockedFunction<typeof fetchSacredCalendar>;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-06T06:00:00Z'), doNotFake: ['nextTick', 'setImmediate'] });
  mockFetch.mockReset();
  (router.push as jest.Mock).mockReset();
  resetTimingPlaceForTests();
  mockBirthState = { birth: null, missing: false };
});
afterEach(() => jest.useRealTimers());

const renderSegment = () => render(<ThemeProvider><CalendarSegment /></ThemeProvider>);

describe('CalendarSegment', () => {
  it('opens on the current month and lists its festivals and vrats', async () => {
    mockFetch.mockResolvedValue(CALENDAR_2026);
    const { getByText, findByText } = renderSegment();
    expect(getByText('December 2026')).toBeTruthy();
    expect(await findByText('Utpanna Ekadashi')).toBeTruthy();
    expect(getByText('Parana 5 Dec, 6:59 AM – 9:04 AM')).toBeTruthy();
    expect(getByText('Margashirsha Purnima')).toBeTruthy();
    expect(mockFetch).toHaveBeenCalledWith(2026, null);
  });

  it('opens the day view for a date and the sacred-day page for an Ekadashi', async () => {
    mockFetch.mockResolvedValue(CALENDAR_2026);
    const { getByTestId, findByTestId } = renderSegment();
    fireEvent.press(getByTestId('calendar-day-2026-12-10'));
    expect(router.push).toHaveBeenCalledWith('/timing-day/2026-12-10');
    fireEvent.press(await findByTestId('calendar-event-ekadashi-utpanna-2026-12-04'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/sacred-day/[id]', params: { id: 'ekadashi-utpanna-2026-12-04' } });
    // A moon day has no sacred-day page: it opens its day view.
    fireEvent.press(getByTestId('calendar-event-purnima-2026-12-23'));
    expect(router.push).toHaveBeenLastCalledWith('/timing-day/2026-12-22');
  });

  it('moves between months and loads the next year at the year boundary', async () => {
    mockFetch.mockResolvedValue(CALENDAR_2026);
    const { getByLabelText, findByText } = renderSegment();
    await findByText('Utpanna Ekadashi');
    fireEvent.press(getByLabelText('Next month'));
    expect(await findByText('January 2027')).toBeTruthy();
    await waitFor(() => expect(mockFetch).toHaveBeenCalledWith(2027, null));
  });

  it('lists an eclipse with its local times and sutak, and opens its day view', async () => {
    mockFetch.mockResolvedValue(CALENDAR_2026);
    const { getByLabelText, findByText, getByText, getByTestId } = renderSegment();
    await findByText('Utpanna Ekadashi');
    for (let i = 0; i < 9; i++) fireEvent.press(getByLabelText('Previous month'));
    expect(await findByText('Total Lunar Eclipse (Chandra Grahan)')).toBeTruthy();
    expect(getByText('Visible 6:26 PM – 6:47 PM (partial, from moonrise) · Sutak from 9:39 AM')).toBeTruthy();
    fireEvent.press(getByTestId('calendar-event-eclipse-lunar-2026-03-03'));
    expect(router.push).toHaveBeenLastCalledWith('/timing-day/2026-03-03');
  });

  it('shows an error with retry when the calendar can\'t load', async () => {
    mockFetch.mockRejectedValue(new Error('calendar 500'));
    const { findByText } = renderSegment();
    expect(await findByText('Try again')).toBeTruthy();
  });

  it('loads the calendar again for a city chosen on the place chip', async () => {
    mockFetch.mockResolvedValue(CALENDAR_2026);
    const { findByText } = renderSegment();
    expect(await findByText('Utpanna Ekadashi')).toBeTruthy();
    const london = POPULAR_PLACES.find((p) => p.name === 'London')!;
    await act(async () => {
      await setTimingPlace(london);
    });
    await waitFor(() => expect(mockFetch).toHaveBeenLastCalledWith(2026, london));
  });

  describe('personal layer', () => {
    const PLAN: SavedMuhurat = {
      id: 'plan-1',
      eventDescription: 'Housewarming puja',
      startDate: '2026-12-08',
      endDate: '2026-12-14',
      createdAt: '2026-12-01T10:00:00Z',
      result: {
        rankedWindows: [{ start: '2026-12-10T05:44:00.000Z', end: '2026-12-10T06:32:00.000Z', quality: 'Abhijit', type: 'abhijit', isAuspicious: true }],
        recommendation: null, suggestion: null, reasoning: null,
        location: { label: 'New Delhi', timeZone: 'Asia/Kolkata', source: 'ip' },
      },
    };

    it('marks only the days that favour the person, quietly', async () => {
      mockBirthState = { birth: BIRTH, missing: false };
      mockFetch.mockResolvedValue(CALENDAR_2026);
      const { findByText, queryByTestId, getByTestId } = renderSegment();
      await findByText('Utpanna Ekadashi');
      const month = personalMonth(2026, 11, CALENDAR_2026.timeZone, BIRTH);
      const good = [...month].filter(([, r]) => r.feel === 'strong').map(([d]) => d);
      const rest = [...month].filter(([, r]) => r.feel !== 'strong').map(([d]) => d);
      expect(good.length).toBeGreaterThan(0);
      // A minority of days: the grid stays calm.
      expect(good.length).toBeLessThan(month.size / 2);
      for (const d of good) expect(getByTestId(`calendar-good-${d}`)).toBeTruthy();
      for (const d of rest) expect(queryByTestId(`calendar-good-${d}`)).toBeNull();
      expect(getByTestId('calendar-personal-legend')).toBeTruthy();
      // Today's card reads the day for them.
      expect(getByTestId('for-you-card-reading')).toBeTruthy();
    });

    it('marks a saved plan on its best window\'s date, lists it and opens it', async () => {
      mockBirthState = { birth: BIRTH, missing: false };
      mockFetch.mockResolvedValue(CALENDAR_2026);
      const onOpenPlan = jest.fn();
      const { findByText, getByTestId, getByText } = render(
        <ThemeProvider><CalendarSegment plans={[PLAN]} onOpenPlan={onOpenPlan} /></ThemeProvider>
      );
      await findByText('Utpanna Ekadashi');
      expect(getByTestId('calendar-plan-2026-12-10')).toBeTruthy();
      expect(getByText('Housewarming puja')).toBeTruthy();
      fireEvent.press(getByTestId('calendar-plan-row-plan-1'));
      expect(onOpenPlan).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-12-10', item: PLAN }));
    });

    it('asks for the birth date when the profile has none', async () => {
      mockBirthState = { birth: null, missing: true };
      mockFetch.mockResolvedValue(CALENDAR_2026);
      const { findByTestId, queryByTestId } = renderSegment();
      fireEvent.press(await findByTestId('for-you-card-add-birth'));
      expect(router.push).toHaveBeenCalledWith('/(tabs)/profile?edit=birth_dt');
      expect(queryByTestId('calendar-personal-legend')).toBeNull();
    });
  });
});
