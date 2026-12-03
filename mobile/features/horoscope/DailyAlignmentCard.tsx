import React, { useMemo } from 'react';
import {
  View,
} from 'react-native';
import { Text } from '@/components/ui/Text';
import { ConstellationLoader } from '@/components/ui/ConstellationLoader';
import { FocusAreaCard } from './FocusAreaCard';
import { sortFocusAreasByTime } from './focusAreaOrder';
import type { BirthChart } from '@core/vedic/types';
import type { DailyFocusArea } from '@core/types/dailyAlignment';

interface Props {
  chart: BirthChart | null;
  focusAreas: DailyFocusArea[];
  gender?: string | null;
  isLoading: boolean;
  error: string | null;
}

export function DailyAlignmentCard({ chart, focusAreas, gender, isLoading, error }: Props) {
  // Cards follow the day: earliest window first, "Any time today" last.
  const orderedFocusAreas = useMemo(() => sortFocusAreasByTime(focusAreas), [focusAreas]);

  if (isLoading) {
    return (
      <View className="py-2">
        <ConstellationLoader
          size={150}
          message="Reading the cosmos…"
        />
      </View>
    );
  }

  if (error) {
    return <Text className="text-center font-body text-sm text-error">{error}</Text>;
  }

  if (focusAreas.length === 0) {
    return (
      <Text className="text-center font-body text-sm leading-[24px] text-on-surface-variant">
        Add your birth details in Profile to unlock your daily alignment.
      </Text>
    );
  }

  return (
    <View>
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
