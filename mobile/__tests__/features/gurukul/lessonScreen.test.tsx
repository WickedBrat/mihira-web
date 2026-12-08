import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@/lib/theme-context';
import GurukulLessonScreen from '@/app/gurukul/lesson/[id]';
import { loadGurukulProgress } from '@/lib/gurukulProgress';
import { recordVowPart } from '@/lib/vow';
import { apiFetch } from '@/lib/apiFetch';

let mockParams: { id: string } = { id: 'relationships-1' };
let mockSignedIn = false;
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('moti', () => ({ MotiView: require('react-native').View }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: { children?: React.ReactNode }) => children ?? null }));
jest.mock('nativewind', () => ({ ...jest.requireActual('nativewind'), useColorScheme: () => ({ setColorScheme: jest.fn() }) }));
jest.mock('@/lib/haptics', () => ({ hapticLight: jest.fn(), hapticMedium: jest.fn(), hapticSuccess: jest.fn() }));
jest.mock('@/lib/analytics', () => ({
  analytics: new Proxy({}, { get: (target: Record<string, jest.Mock>, key: string) => (target[key] ??= jest.fn()) }),
}));
jest.mock('@/lib/apiFetch', () => ({ apiFetch: jest.fn() }));
jest.mock('@/lib/auth', () => ({ useAuth: () => ({ isLoaded: true, isSignedIn: mockSignedIn, userId: mockSignedIn ? 'user-a' : null }) }));
// The sheet's gesture library can't load under Jest; its behaviour is covered by the access tests.
jest.mock('@/features/gurukul/GurukulAccessSheet', () => ({ GurukulAccessSheet: () => null }));
jest.mock('@/features/vow/useVow', () => ({ useVow: () => ({ status: { vow: 'mastery', count: 2, length: 20, everKept: false }, changeVow: jest.fn() }) }));
jest.mock('@/lib/vow', () => ({ recordVowPart: jest.fn().mockResolvedValue(undefined) }));

const mockFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

function renderScreen() {
  return render(<ThemeProvider><GurukulLessonScreen /></ThemeProvider>);
}

describe('Gurukul lesson screen', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    mockParams = { id: 'relationships-1' };
    mockSignedIn = false;
    mockFetch.mockResolvedValue(new Response(JSON.stringify({ explanation: { summary: 'Say what helps.', explanation: 'More.' } })));
  });

  it('completing a lesson stores the reflection, records Mastery\'s "study" part, and shows the badge to keep', async () => {
    const screen = renderScreen();
    await waitFor(() => expect(screen.getByTestId('step-passage')).toBeTruthy());
    // Passage, meaning, across the texts, in your life, reflect, carry it.
    for (let i = 0; i < 4; i += 1) fireEvent.press(screen.getByText(/^(Next|Write a few words first)$/));
    fireEvent.changeText(screen.getByTestId('reflection-input'), 'I will pause before I reply.');
    fireEvent.press(screen.getByText('Next'));
    fireEvent.press(screen.getByText('I’ll try this'));

    await waitFor(() => expect(screen.getByTestId('step-complete')).toBeTruthy());
    await waitFor(() => expect(recordVowPart).toHaveBeenCalledWith('study'));
    expect(screen.getByTestId('badge-lesson:relationships-1')).toBeTruthy();
    expect(screen.getByTestId('keep-badges-note')).toHaveTextContent(/Sign in to keep this badge/);
    const p = await loadGurukulProgress();
    expect(p.completed['relationships-1'].reflection).toBe('I will pause before I reply.');
    expect(p.unsent).toEqual(['relationships-1']);
  });

  it('opening a lesson and leaving records nothing', async () => {
    const screen = renderScreen();
    await waitFor(() => expect(screen.getByTestId('step-passage')).toBeTruthy());
    fireEvent.press(screen.getByLabelText('Close lesson'));
    expect(recordVowPart).not.toHaveBeenCalled();
    expect((await loadGurukulProgress()).completed).toEqual({});
  });

  it('signed out, the second lesson is not open', async () => {
    mockParams = { id: 'relationships-2' };
    const screen = renderScreen();
    await waitFor(() => expect(screen.getByText('Sign in to continue this course.')).toBeTruthy());
  });

  it('the vow course is not open before a vow is kept', async () => {
    mockParams = { id: 'the-steady-mind-1' };
    mockSignedIn = true;
    const screen = renderScreen();
    await waitFor(() => expect(screen.getByText('This course opens when any of your streaks reaches 7 days.')).toBeTruthy());
  });
});
