import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@/lib/theme-context';
import { REFLECTION_DONE_KEY, isReflectionDoneOn, toLocalDateKey } from '@/lib/reflectionDone';
import DailyArthReflectScreen from '@/app/daily-arth/reflect';

const mockBack = jest.fn();
const reflection = {
  summary: 'Act without clinging.',
  explanation: 'Do the work; release the outcome.',
  dailyPractice: ['Finish one task fully.'],
  reflectionPrompts: ['What am I holding too tightly?'],
  mantra: 'Karma, not phala.',
};

jest.mock('expo-router', () => ({
  router: { back: () => mockBack() },
  useLocalSearchParams: () => ({
    quoteId: '42',
    quote: 'You have a right to your actions',
    source: 'Bhagavad Gita',
    reflection: JSON.stringify(reflection),
  }),
}));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children?: React.ReactNode }) => children ?? null,
}));
jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));
jest.mock('@/components/ui/ConstellationLoader', () => ({ ConstellationLoader: () => null }));
jest.mock('@/lib/haptics', () => ({ hapticLight: jest.fn(), hapticMedium: jest.fn() }));
jest.mock('@/lib/dailyArthReflectionClient', () => ({ getDailyArthReflection: jest.fn() }));

function renderScreen() {
  return render(
    <ThemeProvider>
      <DailyArthReflectScreen />
    </ThemeProvider>
  );
}

describe('Daily Arth reflection screen', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockBack.mockClear();
  });

  it('opening and backing out records nothing', async () => {
    const screen = renderScreen();
    await screen.findByText('Mark reflection done');

    fireEvent.press(screen.getByLabelText('Go back'));

    expect(mockBack).toHaveBeenCalled();
    await expect(AsyncStorage.getItem(REFLECTION_DONE_KEY)).resolves.toBeNull();
    await expect(isReflectionDoneOn(new Date())).resolves.toBe(false);
  });

  it('"Mark reflection done" stores today on the phone and shows the done state', async () => {
    const screen = renderScreen();

    await act(async () => {
      fireEvent.press(await screen.findByText('Mark reflection done'));
    });

    await waitFor(() => expect(screen.getByText('Reflection done for today')).toBeTruthy());
    await expect(isReflectionDoneOn(new Date())).resolves.toBe(true);
  });

  it('shows the done state when today was already marked', async () => {
    await AsyncStorage.setItem(
      REFLECTION_DONE_KEY,
      JSON.stringify({ [toLocalDateKey(new Date())]: { quoteId: 42, doneAt: new Date().toISOString() } })
    );

    const screen = renderScreen();

    expect(await screen.findByText('Reflection done for today')).toBeTruthy();
    expect(screen.queryByText('Mark reflection done')).toBeNull();
  });
});
