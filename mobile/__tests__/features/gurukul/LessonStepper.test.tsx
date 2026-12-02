import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ThemeProvider } from '@/lib/theme-context';
import { analytics } from '@/lib/analytics';
import { LessonStepper } from '@/features/gurukul/lesson/LessonStepper';
import { getLesson, getPassage } from '@/features/gurukul/content';
import { apiFetch } from '@/lib/apiFetch';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true } }));
jest.mock('moti', () => ({ MotiView: require('react-native').View }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children?: React.ReactNode }) => children ?? null,
}));
jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));
jest.mock('@/lib/haptics', () => ({ hapticLight: jest.fn(), hapticMedium: jest.fn(), hapticSuccess: jest.fn() }));
jest.mock('@/lib/analytics', () => ({
  analytics: new Proxy({}, { get: (target: Record<string, jest.Mock>, key: string) => (target[key] ??= jest.fn()) }),
}));
jest.mock('@/lib/apiFetch', () => ({ apiFetch: jest.fn() }));

const mockFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;
const lesson = getLesson('relationships-1')!;
const passage = getPassage(lesson.passage_id)!;
const EXPLANATION = { summary: 'Speak what is true, kind and helpful.', explanation: 'First thought.\n\nSecond thought.' };

function renderStepper(onFinish = jest.fn(), signedIn = false) {
  const screen = render(
    <ThemeProvider>
      <LessonStepper
        lesson={lesson}
        passage={passage}
        signedIn={signedIn}
        onFinish={onFinish}
        onClose={jest.fn()}
        completion={<Text testID="completion">Done</Text>}
      />
    </ThemeProvider>
  );
  return { screen, onFinish };
}

const next = (screen: ReturnType<typeof render>) =>
  fireEvent.press(screen.getByText(/^(Next|Finish lesson|Write a few words to finish)$/));

describe('LessonStepper (passage, explanation, reflection)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockFetch.mockReset();
    mockFetch.mockResolvedValue(new Response(JSON.stringify({ explanation: EXPLANATION })));
  });

  it('shows the passage with the shared Ask verse card, then the server explanation, then the reflection', async () => {
    const { screen } = renderStepper();
    expect(screen.getByTestId('step-passage')).toBeTruthy();
    expect(screen.getByText('Bhagavad Gita 17.15')).toBeTruthy();
    expect(screen.getByText(passage.translation)).toBeTruthy();
    expect(screen.getByTestId('review-note')).toHaveTextContent('Translation by Mihira, drawn from the Sanskrit.');
    fireEvent.press(screen.getByTestId(`toggle-reference-${passage.id}`));
    expect(screen.getByText(/Swami Swarupananda, 1909/)).toBeTruthy();

    next(screen);
    await waitFor(() => expect(screen.getByText(EXPLANATION.summary)).toBeTruthy());
    expect(screen.getByText('Second thought.')).toBeTruthy();
    expect(mockFetch).toHaveBeenCalledWith('/api/gurukul/explanation/gita-17-15', expect.anything());
    // Cached on the phone for next time (offline).
    expect(await AsyncStorage.getItem('gurukul_explanation_v1:gita-17-15')).toContain(EXPLANATION.summary);

    next(screen);
    expect(screen.getByTestId('step-reflect')).toBeTruthy();
    expect(screen.getByText(lesson.reflection_prompt)).toBeTruthy();
  });

  it('opening and leaving counts for nothing: finishing needs a reflection of at least three words', async () => {
    const { screen, onFinish } = renderStepper();
    next(screen);
    await waitFor(() => expect(screen.getByTestId('step-explanation')).toBeTruthy());
    next(screen);

    expect(screen.getByText('Write a few words to finish')).toBeTruthy();
    next(screen);
    expect(screen.getByTestId('step-reflect')).toBeTruthy();

    fireEvent.changeText(screen.getByTestId('reflection-input'), 'be kind');
    next(screen);
    expect(screen.getByTestId('step-reflect')).toBeTruthy();
    expect(onFinish).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByTestId('reflection-input'), '  I will be kinder at dinner.  ');
    expect(screen.getByText('Finish lesson')).toBeTruthy();
    next(screen);
    expect(screen.getByTestId('completion')).toBeTruthy();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith('I will be kinder at dinner.');
    expect(analytics.gurukulStepViewed).toHaveBeenCalledWith({ lesson_id: lesson.id, step_index: 3, step_type: 'complete' });

    // Reflection text never reaches analytics.
    const sent = JSON.stringify(Object.values(analytics).map((fn) => (fn as jest.Mock).mock.calls));
    expect(sent).not.toContain('kinder');
  });

  it('keeps a reflection draft on the phone while typing', async () => {
    jest.useFakeTimers();
    try {
      const { screen } = renderStepper();
      next(screen);
      next(screen);
      fireEvent.changeText(screen.getByTestId('reflection-input'), 'Half a thought');
      await act(async () => { jest.advanceTimersByTime(500); });
      jest.useRealTimers();
      await waitFor(async () => expect(await AsyncStorage.getItem('gurukul_reflection_drafts_v1')).toContain('Half a thought'));
    } finally {
      jest.useRealTimers();
    }
  });

  it('works offline: without an explanation the lesson can still be finished', async () => {
    mockFetch.mockRejectedValue(new Error('offline'));
    const { screen, onFinish } = renderStepper();
    next(screen);
    await waitFor(() => expect(screen.getByTestId('explanation-unavailable')).toBeTruthy());
    next(screen);
    fireEvent.changeText(screen.getByTestId('reflection-input'), 'I will listen first.');
    next(screen);
    expect(onFinish).toHaveBeenCalledWith('I will listen first.');
  });

  it('Back returns to the previous card', async () => {
    const { screen } = renderStepper();
    next(screen);
    await waitFor(() => expect(screen.getByTestId('step-explanation')).toBeTruthy());
    fireEvent.press(screen.getByTestId('lesson-back'));
    expect(screen.getByTestId('step-passage')).toBeTruthy();
  });
});
