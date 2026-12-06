import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@/lib/theme-context';
import { MuhuratHistoryList } from '@/features/muhurat/components/MuhuratHistoryList';
import type { SavedMuhurat } from '@core/types/muhurat';

jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));

function saved(id: string, eventDescription: string): SavedMuhurat {
  return {
    id,
    eventDescription,
    startDate: '2027-03-01',
    endDate: '2027-03-31',
    createdAt: '2026-12-06T10:00:00.000Z',
    result: { rankedWindows: [], recommendation: 'Yes', suggestion: null, reasoning: null },
  };
}

const renderList = (items: SavedMuhurat[], onSelect = jest.fn()) =>
  render(
    <ThemeProvider>
      <MuhuratHistoryList items={items} onSelect={onSelect} />
    </ThemeProvider>
  );

describe('MuhuratHistoryList', () => {
  it('renders nothing for an empty list', () => {
    const { queryByText } = renderList([]);
    expect(queryByText('Past searches')).toBeNull();
  });

  it('shows "Past searches" and one row per item; pressing a row calls onSelect with it', () => {
    const onSelect = jest.fn();
    const items = [saved('1', 'Griha pravesh'), saved('2', 'Sign the lease')];
    const { getByText } = renderList(items, onSelect);

    expect(getByText('Past searches')).toBeTruthy();
    expect(getByText('Griha pravesh')).toBeTruthy();
    expect(getByText('Sign the lease')).toBeTruthy();

    fireEvent.press(getByText('Sign the lease'));
    expect(onSelect).toHaveBeenCalledWith(items[1]);
  });

  it('reads a just-added row\'s date-times as the phone\'s own days', () => {
    // A just-finished search carries the app's request dates: local noon, sent as UTC.
    const item = {
      ...saved('local-1', 'Mundan'),
      startDate: new Date(2027, 2, 1, 12).toISOString(),
      endDate: new Date(2027, 2, 7, 12).toISOString(),
    };
    const { getByText } = renderList([item]);
    expect(getByText(/^Mar 1 – Mar 7, 2027/)).toBeTruthy();
  });
});
