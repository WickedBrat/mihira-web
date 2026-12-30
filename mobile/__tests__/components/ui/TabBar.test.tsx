import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { TabBar } from '@/components/ui/TabBar';
import { Text } from '@/components/ui/Text';

let mockFocused = true;
jest.mock('expo-router', () => ({ useIsFocused: () => mockFocused }));
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 24, bottom: 48, left: 0, right: 0 }),
}));
jest.mock('@/lib/theme-context', () => ({
  useOptionalTheme: () => null,
  useTheme: () => ({ isDark: true, colors: { secondaryFixed: '#ffb040', onSurfaceVariant: '#cccccc' } }),
}));
jest.mock('react-native-gesture-handler', () => {
  const pan: Record<string, () => unknown> = {};
  for (const name of ['enabled', 'onBegin', 'onUpdate', 'onEnd']) pan[name] = () => pan;
  return {
    Gesture: { Pan: () => pan },
    GestureDetector: ({ children }: { children: React.ReactNode }) => children,
  };
});
jest.mock('@/lib/haptics', () => ({ hapticLight: jest.fn() }));
jest.mock('@/components/ui/AppBlurView', () => ({ AppBlurView: () => null }));

const props = {
  state: { index: 0, routes: ['index', 'muhurat', 'ask', 'gurukul', 'profile'].map((name) => ({ key: name, name })) },
  emitter: { emit: jest.fn() },
  navigateToTab: jest.fn(),
} as unknown as React.ComponentProps<typeof TabBar>;

const originalOS = Platform.OS;
const setOS = (os: typeof Platform.OS) => Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
const bar = () => screen.getByTestId('tab-bar', { includeHiddenElements: true });

function App({ sheet = false }: { sheet?: boolean }) {
  return (
    <>
      <BottomSheet visible={sheet} onClose={jest.fn()}>
        <Text>Sheet</Text>
      </BottomSheet>
      <TabBar {...props} />
    </>
  );
}

describe('TabBar', () => {
  beforeEach(() => {
    mockFocused = true;
  });
  afterEach(() => setOS(originalOS));

  it('sits above the Android system navigation bar on a solid background', async () => {
    setOS('android');
    await render(<App />);
    expect(StyleSheet.flatten(bar().props.style).bottom).toBe(58);
    expect(screen.getByTestId('tab-bar-solid-background')).toBeTruthy();
  });

  it('keeps its place and blur on iOS', async () => {
    setOS('ios');
    await render(<App />);
    expect(StyleSheet.flatten(bar().props.style).bottom).toBe(10);
    expect(screen.queryByTestId('tab-bar-solid-background')).toBeNull();
  });

  it('gets out of the way while a sheet is open on this screen', async () => {
    const view = await render(<App sheet />);
    expect(bar().props.pointerEvents).toBe('none');
    await act(async () => {
      view.unmount();
    });
    await render(<App />);
    expect(bar().props.pointerEvents).toBe('box-none');
  });

  it('stays when the open sheet belongs to a tab that is not focused', async () => {
    mockFocused = false;
    await render(<App sheet />);
    expect(bar().props.pointerEvents).toBe('box-none');
  });
});
