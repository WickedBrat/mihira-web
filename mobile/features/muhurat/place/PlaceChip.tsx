// Sacred Timing › the city timings are worked out for, a quiet link under the header. Tap to change it.
import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronDown, MapPin } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { clockNowIn, deviceTimeZone, placeLabel, timeZoneName, type AutoLocation, type TimingPlace } from './timingPlace';

interface PlaceChipProps {
  place: TimingPlace | null;
  auto: AutoLocation | null;
  onPress: () => void;
  /** For tests: the time "now". */
  now?: Date;
}

/** The chip's two lines: the place, then its time zone and (if not the phone's) the time there. */
export function chipLines(place: TimingPlace | null, auto: AutoLocation | null, now: Date = new Date()): { title: string; detail: string } {
  if (place) {
    const sameZoneAsPhone = place.timeZone === deviceTimeZone();
    const clock = clockNowIn(place.timeZone, now);
    return {
      title: placeLabel(place),
      detail: sameZoneAsPhone || !clock ? timeZoneName(place.timeZone) : `${timeZoneName(place.timeZone)} · ${clock} there now`,
    };
  }
  if (auto?.source === 'default') return { title: 'New Delhi', detail: 'Couldn’t tell where you are' };
  return { title: auto?.label ?? 'Where you are', detail: 'From your connection' };
}

/**
 * A quiet one-line link under the header: pin, city, chevron. The second line only shows when it
 * says something useful (another time zone, or that we fell back to New Delhi).
 */
export function PlaceChip({ place, auto, onPress, now }: PlaceChipProps) {
  const { colors } = useTheme();
  const { title, detail } = chipLines(place, auto, now);
  const showDetail = place ? detail.includes('there now') : auto?.source === 'default';
  return (
    <Pressable
      testID="timing-place-chip"
      accessibilityRole="button"
      accessibilityLabel={`Timings for ${title}. ${detail}. Change place`}
      onPress={onPress}
      hitSlop={{ top: 10, bottom: 10, left: 16, right: 16 }}
      className="items-center self-center active:opacity-60"
    >
      <View className="flex-row items-center gap-1.5">
        <MapPin size={13} color={colors.onSurfaceVariant} />
        <Text numberOfLines={1} className="font-body-medium text-sm text-on-surface-variant">{title}</Text>
        <ChevronDown size={14} color={colors.onSurfaceVariant} />
      </View>
      {showDetail ? (
        <Text numberOfLines={1} className="mt-0.5 font-body text-[11px] text-on-surface-variant opacity-70">{detail}</Text>
      ) : null}
    </Pressable>
  );
}
