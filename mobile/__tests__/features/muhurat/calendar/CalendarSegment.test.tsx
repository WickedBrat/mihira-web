import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ThemeProvider } from '@/lib/theme-context';
import { CalendarSegment } from '@/features/muhurat/calendar/CalendarSegment';
import { fetchSacredCalendar } from '@/features/muhurat/calendar/timingClient';
import { CALENDAR_2026 } from '@/features/muhurat/calendar/__fixtures__/sacredTiming';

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

const mockFetch = fetchSacredCalendar as jest.MockedFunction<typeof fetchSacredCalendar>;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-06T06:00:00Z'), doNotFake: ['nextTick', 'setImmediate'] });
  mockFetch.mockReset();
  (router.push as jest.Mock).mockReset();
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
    expect(getByText('New Delhi')).toBeTruthy();
    expect(mockFetch).toHaveBeenCalledWith(2026);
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
    await waitFor(() => expect(mockFetch).toHaveBeenCalledWith(2027));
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
});
