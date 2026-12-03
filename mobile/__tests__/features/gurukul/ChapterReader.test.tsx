import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@/lib/theme-context';
import { apiFetch } from '@/lib/apiFetch';
import { ChapterReader } from '@/features/gurukul/reader/ChapterReader';
import GitaChapterScreen from '@/app/gurukul/gita/[chapter]';
import { handleGitaChapterRequest } from '@core/server/routes/gurukul';

jest.mock('@/lib/apiFetch', () => ({ apiFetch: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ chapter: '2' }),
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@/lib/connectivity', () => ({ checkInternetReachable: () => Promise.resolve(true) }));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children?: React.ReactNode }) => children ?? null,
}));
jest.mock('nativewind', () => ({
  ...jest.requireActual('nativewind'),
  useColorScheme: () => ({ setColorScheme: jest.fn() }),
}));
jest.mock('@/components/ui/BottomSheet', () => ({
  BottomSheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) => (visible ? children : null),
}));
jest.mock('@/lib/haptics', () => ({ hapticLight: jest.fn() }));
jest.mock('@/lib/analytics', () => ({
  analytics: new Proxy({}, { get: (target: Record<string, jest.Mock>, key: string) => (target[key] ??= jest.fn()) }),
}));

const mockFetch = apiFetch as jest.Mock;
const online = () => Promise.resolve(true);
const offline = () => Promise.resolve(false);

function renderReader(check = online) {
  return render(
    <ThemeProvider>
      <ChapterReader chapter={2} checkOnline={check} onSelectVerse={jest.fn()} />
    </ThemeProvider>
  );
}

describe('Gita reader chapter', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockFetch.mockReset();
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('renders chapter 2 from the API, caches it, and opens a verse sheet', async () => {
    // The real route handler stands in for the server; the real screen renders the chapter.
    mockFetch.mockImplementation(async () => handleGitaChapterRequest('2'));
    const screen = render(
      <ThemeProvider>
        <GitaChapterScreen />
      </ThemeProvider>
    );
    expect(screen.getByTestId('reader-loading')).toBeTruthy();

    await waitFor(() => expect(screen.getByTestId('reader-chapter')).toBeTruthy());
    expect(mockFetch).toHaveBeenCalledWith('/api/gurukul/gita/2', expect.anything());
    expect(screen.getByText('Chapter 2')).toBeTruthy();
    expect(screen.getByText('You have a claim on action alone, never on the fruits of action.')).toBeTruthy();
    expect(screen.getAllByText('Gita 2.47').length).toBeGreaterThan(0);

    fireEvent.press(screen.getByTestId('toggle-reference-gita-2-47'));
    expect(screen.getAllByText(/Thy right is to work only/).length).toBe(1);

    fireEvent.press(screen.getByTestId('reader-verse-2.47'));
    expect(screen.getByTestId('verse-sheet')).toBeTruthy();
    expect(screen.getByText('Ask Mihira about this verse')).toBeTruthy();

    expect(await AsyncStorage.getItem('gurukul_gita_chapter_v1:2')).toContain('gita-2-47');
  });

  it('uses the cached chapter without calling the API', async () => {
    const body = await handleGitaChapterRequest('2').json();
    await AsyncStorage.setItem('gurukul_gita_chapter_v1:2', JSON.stringify(body));
    const screen = renderReader();
    await waitFor(() => expect(screen.getByTestId('reader-chapter')).toBeTruthy());
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('shows the offline state when the request fails without a connection', async () => {
    mockFetch.mockRejectedValue(new Error('Network request failed'));
    const screen = renderReader(offline);
    await waitFor(() => expect(screen.getByTestId('reader-offline')).toBeTruthy());
    expect(screen.getByText('You’re offline')).toBeTruthy();
  });

  it('shows an error state with retry when the server fails', async () => {
    mockFetch.mockResolvedValueOnce(new Response('{}', { status: 500 }));
    const screen = renderReader();
    await waitFor(() => expect(screen.getByTestId('reader-error')).toBeTruthy());
    mockFetch.mockImplementation(async () => handleGitaChapterRequest('2'));
    fireEvent.press(screen.getByText('Try again'));
    await waitFor(() => expect(screen.getByTestId('reader-chapter')).toBeTruthy());
  });
});
