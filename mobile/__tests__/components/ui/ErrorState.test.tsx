import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@/lib/theme-context';
import { ERROR_COPY, ErrorState } from '@/components/ui/ErrorState';

jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

describe('ErrorState', () => {
  it('shows the kind’s calm copy and retries', () => {
    const onRetry = jest.fn();
    const screen = renderWithTheme(<ErrorState kind="server" onRetry={onRetry} />);

    expect(screen.getByText(ERROR_COPY.server.title)).toBeTruthy();
    expect(screen.getByText(ERROR_COPY.server.message)).toBeTruthy();
    fireEvent.press(screen.getByText('Try again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('uses overrides and a secondary action', () => {
    const onDismiss = jest.fn();
    const screen = renderWithTheme(
      <ErrorState
        kind="offline"
        title="Custom title"
        message="Custom line."
        retryLabel="Send again"
        onRetry={jest.fn()}
        secondaryAction={{ label: 'Dismiss', onPress: onDismiss }}
      />,
    );

    expect(screen.getByText('Custom title')).toBeTruthy();
    expect(screen.getByText('Send again')).toBeTruthy();
    fireEvent.press(screen.getByText('Dismiss'));
    expect(onDismiss).toHaveBeenCalled();
  });

  it('inline variant is one line with a retry link', () => {
    const onRetry = jest.fn();
    const screen = renderWithTheme(
      <ErrorState variant="inline" kind="server" message="Showing an earlier reading. Couldn’t refresh." onRetry={onRetry} />,
    );

    expect(screen.queryByText(ERROR_COPY.server.title)).toBeNull();
    fireEvent.press(screen.getByText('Try again'));
    expect(onRetry).toHaveBeenCalled();
  });
});
