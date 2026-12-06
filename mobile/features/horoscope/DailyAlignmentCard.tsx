import React, { useMemo } from 'react';
import {
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { ConstellationLoader } from '@/components/ui/ConstellationLoader';
import { ErrorState } from '@/components/ui/ErrorState';
import { SacredButton } from '@/components/ui/SacredButton';
import type { RequestErrorKind } from '@/lib/requestError';
import { FocusAreaCard } from './FocusAreaCard';
import { sortFocusAreasByTime } from './focusAreaOrder';
import type { BirthChart } from '@core/vedic/types';
import type { DailyFocusArea } from '@core/types/dailyAlignment';

interface Props {
  chart: BirthChart | null;
  focusAreas: DailyFocusArea[];
  gender?: string | null;
  isLoading: boolean;
  errorKind: RequestErrorKind | null;
  /** focusAreas are an earlier saved reading (today's couldn't be fetched). */
  isShowingEarlier?: boolean;
  /** The birth detail Profile still needs before there is anything to ask for; null when none. */
  missingBirthField?: 'birth_dt' | 'birth_place' | null;
  onRetry: () => void;
}

export function DailyAlignmentCard({
  chart,
  focusAreas,
  gender,
  isLoading,
  errorKind,
  isShowingEarlier = false,
  missingBirthField = null,
  onRetry,
}: Props) {
  // Cards follow the day: earliest window first, "Any time today" last.
  const orderedFocusAreas = useMemo(() => sortFocusAreasByTime(focusAreas), [focusAreas]);

  if (isLoading && focusAreas.length === 0) {
    return (
      <View className="py-2">
        <ConstellationLoader
          size={150}
          message="Reading the cosmos…"
        />
      </View>
    );
  }

  if (errorKind && focusAreas.length === 0) {
    return (
      <ErrorState
        kind={errorKind}
        title="Couldn’t read today’s alignment"
        message={errorKind === 'offline' ? undefined : 'Your reading will be here in a moment. Please try again.'}
        onRetry={onRetry}
      />
    );
  }

  if (focusAreas.length === 0) {
    if (!missingBirthField) return null;
    return (
      <View className="items-center gap-4">
        <Text className="text-center font-body text-sm leading-[24px] text-on-surface-variant">
          Add your birth details in Profile to unlock your daily alignment.
        </Text>
        <SacredButton
          label="Add birth details"
          variant="secondary"
          onPress={() => router.push({ pathname: '/profile', params: { edit: missingBirthField } })}
        />
      </View>
    );
  }

  return (
    <View>
      {isShowingEarlier && (errorKind || isLoading) ? (
        <View className="mb-4" testID="daily-earlier-notice">
          {isLoading ? (
            <Text className="font-body text-[13px] leading-5 text-on-surface-variant">Refreshing today’s reading…</Text>
          ) : (
            <ErrorState
              variant="inline"
              kind={errorKind!}
              message={
                errorKind === 'offline'
                  ? 'You’re offline: showing an earlier reading.'
                  : 'Showing an earlier reading. Couldn’t refresh.'
              }
              onRetry={onRetry}
            />
          )}
        </View>
      ) : null}
      {orderedFocusAreas.map((area, index) => (
        <FocusAreaCard
          key={area.area}
          focusArea={area}
          gender={gender}
          isLast={index === orderedFocusAreas.length - 1}
        />
      ))}
    </View>
  );
}
