import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@/lib/theme-context';
import { MuhuratCard, phoneClockOf, windowTime } from '@/features/muhurat/MuhuratCard';

jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));

const baseProps = {
  hasRequested: true,
  recommendation: 'Yes',
  confidence: null,
  suggestion: 'Go ahead.',
  reasoning: null,
  warnings: null,
  festivalNote: null,
  rankedWindows: [],
  isLoading: false,
  errorKind: null,
  onRetry: jest.fn(),
};

describe('MuhuratCard saved label', () => {
  it('shows "Saved <date>" for a reopened saved result', () => {
    const { getByText } = render(
      <ThemeProvider>
        <MuhuratCard {...baseProps} savedAt="2026-12-06T10:00:00.000Z" />
      </ThemeProvider>
    );
    expect(getByText('Saved Dec 6, 2026')).toBeTruthy();
  });

  it('shows no saved label for a live result', () => {
    const { queryByText } = render(
      <ThemeProvider>
        <MuhuratCard {...baseProps} />
      </ThemeProvider>
    );
    expect(queryByText(/^Saved /)).toBeNull();
  });
});

describe('MuhuratCard on the place\'s clock', () => {
  const start = '2026-11-20T19:14:34.144Z';
  const end = '2026-11-20T20:02:34.144Z';

  it('formats a window in the place\'s zone', () => {
    expect(windowTime(start, 'America/Los_Angeles')).toMatch(/11:14/);
    expect(windowTime(start, 'Asia/Kolkata')).toMatch(/12:44/);
  });

  it('gives the phone\'s time only when the place keeps a different clock', () => {
    expect(phoneClockOf(start, end, 'America/Los_Angeles', 'Asia/Kolkata')).toMatch(/^12:44.*1:32.*Sat 21 Nov$/);
    expect(phoneClockOf(start, end, 'America/Los_Angeles', 'America/Los_Angeles')).toBeNull();
    expect(phoneClockOf(start, end, 'Asia/Calcutta', 'Asia/Kolkata')).toBeNull();
    expect(phoneClockOf(start, end, null, 'Asia/Kolkata')).toBeNull();
  });
});
