import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@/lib/theme-context';
import TimingDayScreen from '@/app/timing-day/[date]';
import { fetchDayTimings } from '@/features/muhurat/calendar/timingClient';
import { DAY_2026_12_06 } from '@/features/muhurat/calendar/__fixtures__/sacredTiming';

jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useLocalSearchParams: () => ({ date: '2026-12-06' }) }));
jest.mock('@/lib/haptics', () => ({ hapticLight: jest.fn() }));
jest.mock('@/components/ui/ConstellationLoader', () => ({ ConstellationLoader: () => null }));
jest.mock('@/components/ui/BottomSheet', () => ({
  BottomSheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) => (visible ? children : null),
}));
jest.mock('@/features/muhurat/calendar/timingClient', () => ({
  fetchDayTimings: jest.fn(),
  getRememberedDayTimings: jest.fn(async () => null),
}));

const mockFetch = fetchDayTimings as jest.MockedFunction<typeof fetchDayTimings>;

beforeEach(() => {
  // 12:00 IST on 6 Dec 2026: Abhijit is running.
  jest.useFakeTimers({ now: new Date('2026-12-06T06:30:00Z'), doNotFake: ['nextTick', 'setImmediate'] });
  mockFetch.mockReset();
  mockFetch.mockResolvedValue(DAY_2026_12_06);
});
afterEach(() => jest.useRealTimers());

const renderScreen = () => render(<ThemeProvider><TimingDayScreen /></ThemeProvider>);

describe('TimingDayScreen', () => {
  it('shows the day\'s key times and Chaughadiya, marks the running period, hides Hora until asked', async () => {
    const { findByText, getByText, queryByText, getAllByText } = renderScreen();
    expect(await findByText('Rahu Kaal')).toBeTruthy();
    expect(getByText('Brahma Muhurta')).toBeTruthy();
    expect(getByText('Udveg')).toBeTruthy();
    expect(getByText('Hasta begins')).toBeTruthy();
    expect(getByText('Day timings · Today')).toBeTruthy();
    expect(getAllByText('Now')).toHaveLength(1);
    expect(queryByText('Hora of Sun')).toBeNull();
    fireEvent.press(getByText('Hora'));
    expect(getByText('Hora of Sun')).toBeTruthy();
    expect(mockFetch).toHaveBeenCalledWith('2026-12-06');
  });

  it('opens a sheet with the period\'s reason and source', async () => {
    const { findByText, getByText, getByTestId } = renderScreen();
    fireEvent.press(await findByText('Rahu Kaal'));
    expect(getByTestId('period-sheet')).toBeTruthy();
    expect(getByText('Rahu Kaal reason text')).toBeTruthy();
    expect(getByText('Rahu Kaal source text')).toBeTruthy();
    expect(getByText('4:06 PM – 5:24 PM')).toBeTruthy();
  });
});
