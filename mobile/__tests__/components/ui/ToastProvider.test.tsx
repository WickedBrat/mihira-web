import React, { useEffect } from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@/lib/theme-context';
import { ToastProvider, useToast } from '@/components/ui/ToastProvider';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));

function Trigger({ onRetry }: { onRetry: () => void }) {
  const { showToast } = useToast();
  useEffect(() => {
    showToast({ type: 'error', title: 'Your purchase didn’t go through', actions: [{ label: 'Try again', onPress: onRetry }] });
  }, [onRetry, showToast]);
  return null;
}

describe('ToastProvider actions', () => {
  it('renders action buttons and runs them', async () => {
    const onRetry = jest.fn();
    const screen = render(
      <ThemeProvider>
        <ToastProvider>
          <Trigger onRetry={onRetry} />
        </ToastProvider>
      </ThemeProvider>,
    );

    fireEvent.press(await screen.findByText('Try again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
