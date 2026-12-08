import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ThemeProvider } from '@/lib/theme-context';
import { StreaksPanel, unlockProgress } from '@/features/streaks/StreaksPanel';
import type { Streak, StreakId } from '@/lib/streaks';

jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/haptics', () => ({ hapticLight: jest.fn() }));

const streak = (id: StreakId, count: number, doneToday = false): Streak => ({ id, count, best: count, doneToday, freeMissUsedOn: null });
const streaks = (a: number, g: number, k: number) => ({ alignment: streak('alignment', a, true), guidance: streak('guidance', g), gurukul: streak('gurukul', k) });

describe('StreaksPanel', () => {
  it('shows all three streaks and lights a lamp per day of the longest one', () => {
    const { getByText, getAllByTestId, queryAllByTestId } = render(<ThemeProvider><StreaksPanel streaks={streaks(2, 4, 0)} unlocked={false} /></ThemeProvider>);
    expect(getByText('Alignment')).toBeTruthy();
    expect(getByText('Guidance')).toBeTruthy();
    expect(getByText('Gurukul')).toBeTruthy();
    expect(getAllByTestId(/^streak-lamp-lit-/)).toHaveLength(4);
    expect(queryAllByTestId(/^streak-lamp-\d/)).toHaveLength(3);
    expect(getByText('3 days to The Steady Mind')).toBeTruthy();
  });

  it('opens The Steady Mind once unlocked', () => {
    const { getByText, getByTestId } = render(<ThemeProvider><StreaksPanel streaks={streaks(0, 0, 0)} unlocked /></ThemeProvider>);
    expect(getByTestId('streaks-panel-open')).toBeTruthy();
    fireEvent.press(getByTestId('streaks-panel'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/gurukul/course/[id]', params: { id: 'the-steady-mind' } });
  });

  it('caps progress at seven', () => {
    expect(unlockProgress(streaks(12, 3, 1))).toBe(7);
  });
});
