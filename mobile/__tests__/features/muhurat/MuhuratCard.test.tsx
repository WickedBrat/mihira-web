import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@/lib/theme-context';
import { MuhuratCard } from '@/features/muhurat/MuhuratCard';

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
