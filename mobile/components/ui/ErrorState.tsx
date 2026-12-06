// components/ui/ErrorState.tsx
// One calm way to say a request failed: a title, one human sentence, "Try again", and an optional
// second action. Screens pass the error *kind* (lib/requestError), never a raw message.
import React from 'react';
import { Pressable, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import type { RequestErrorKind } from '@/lib/requestError';

export const ERROR_COPY: Record<RequestErrorKind, { title: string; message: string }> = {
  offline: {
    title: 'You’re offline',
    message: 'Connect to the internet and try again. Nothing you entered was lost.',
  },
  timeout: {
    title: 'This is taking longer than usual',
    message: 'The connection was slow to answer. Try again in a moment.',
  },
  server: {
    title: 'Mihira couldn’t answer just now',
    message: 'Something went wrong on our side. Please try again.',
  },
  unknown: {
    title: 'Something went wrong',
    message: 'Please try again. If it keeps happening, check your connection.',
  },
};

interface ErrorAction {
  label: string;
  onPress: () => void;
}

interface ErrorStateProps {
  kind: RequestErrorKind;
  /** Overrides the kind's default title / sentence. */
  title?: string;
  message?: string;
  onRetry: () => void;
  retryLabel?: string;
  secondaryAction?: ErrorAction;
  /** 'inline': one quiet line with a "Try again" link, for showing under content that is still useful. */
  variant?: 'block' | 'inline';
  testID?: string;
}

export function ErrorState({
  kind,
  title,
  message,
  onRetry,
  retryLabel = 'Try again',
  secondaryAction,
  variant = 'block',
  testID,
}: ErrorStateProps) {
  const { colors } = useTheme();
  const copy = ERROR_COPY[kind];

  if (variant === 'inline') {
    return (
      <View testID={testID ?? 'error-state-inline'} className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
        {kind === 'offline' ? <WifiOff size={14} color={colors.onSurfaceVariant} /> : null}
        <Text className="font-body text-[13px] leading-5 text-on-surface-variant">{message ?? copy.message}</Text>
        <Pressable accessibilityRole="button" onPress={onRetry} hitSlop={8} className="active:opacity-70">
          <Text className="font-label text-[13px] text-secondary-fixed">{retryLabel}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View testID={testID ?? `error-state-${kind}`} className="items-center gap-3 py-6">
      {kind === 'offline' ? <WifiOff size={26} color={colors.secondaryFixed} /> : null}
      <Text className="text-center font-headline text-xl text-on-surface">{title ?? copy.title}</Text>
      <Text className="max-w-[300px] text-center font-body text-sm leading-6 text-on-surface-variant">
        {message ?? copy.message}
      </Text>
      <View className="mt-1 flex-row flex-wrap items-center justify-center gap-3">
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          className="rounded-full border px-5 py-3 active:opacity-70"
          style={{ borderColor: `${colors.secondaryFixed}55` }}
        >
          <Text className="font-label text-sm text-secondary-fixed">{retryLabel}</Text>
        </Pressable>
        {secondaryAction ? (
          <Pressable accessibilityRole="button" onPress={secondaryAction.onPress} className="px-3 py-3 active:opacity-70">
            <Text className="font-label text-sm text-on-surface-variant">{secondaryAction.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
