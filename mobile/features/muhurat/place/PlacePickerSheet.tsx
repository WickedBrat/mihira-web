// Sacred Timing › "Timings for…": search a city, use where you are, or pick a recent or popular
// city. The chosen city's time zone is found on the phone, from its coordinates.
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Crosshair, MapPin, Search, X } from 'lucide-react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { hapticLight } from '@/lib/haptics';
import { searchPlaces, type PlaceResult } from '@core/vedic/geocode';
import {
  isSupportedLatitude, placeLabel, POPULAR_PLACES, samePlace, timeZoneName,
  type AutoLocation, type TimingPlace,
} from './timingPlace';

export type PlacePickSource = 'search' | 'recent' | 'popular' | 'auto';

interface PlacePickerSheetProps {
  visible: boolean;
  current: TimingPlace | null;
  recent: TimingPlace[];
  auto: AutoLocation | null;
  onClose: () => void;
  onPick: (place: TimingPlace | null, source: PlacePickSource) => void;
}

function useKeyboardHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (event) => setHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener(hideEvent, () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

/** A search result as a place, with its time zone (null if it can't be found). */
export function placeFromResult(result: PlaceResult): TimingPlace | null {
  try {
    // Loaded on first pick: the zone table is large and only needed here.
    const { timeZoneForCoordinates } = require('@core/vedic/timeZone') as typeof import('@core/vedic/timeZone');
    const timeZone = timeZoneForCoordinates(result.latitude, result.longitude);
    if (!timeZone) return null;
    return { name: result.name, detail: result.detail, latitude: result.latitude, longitude: result.longitude, timeZone };
  } catch {
    return null;
  }
}

export function PlacePickerSheet({ visible, current, recent, auto, onClose, onPick }: PlacePickerSheetProps) {
  const { colors } = useTheme();
  const keyboardHeight = useKeyboardHeight();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [status, setStatus] = useState<'idle' | 'searching' | 'failed'>('idle');
  const [notice, setNotice] = useState<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setResults([]);
      setStatus('idle');
      setNotice(null);
    }
  }, [visible]);

  useEffect(() => {
    requestRef.current?.abort();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setStatus('idle');
      return;
    }
    const controller = new AbortController();
    requestRef.current = controller;
    setStatus('searching');
    const timer = setTimeout(() => {
      searchPlaces(trimmed, controller.signal)
        .then((found) => {
          if (controller.signal.aborted) return;
          setResults(found);
          setStatus('idle');
        })
        .catch(() => {
          if (!controller.signal.aborted) setStatus('failed');
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const pick = (place: TimingPlace | null, source: PlacePickSource) => {
    if (place && !isSupportedLatitude(place.latitude)) {
      setNotice(`Timings can’t be worked out this far from the equator, so ${place.name} isn’t available.`);
      return;
    }
    hapticLight();
    Keyboard.dismiss();
    onPick(place, source);
  };

  const pickResult = (result: PlaceResult) => {
    const place = placeFromResult(result);
    if (!place) {
      setNotice(`Couldn’t find the time zone for ${result.name}. Try a nearby city.`);
      return;
    }
    pick(place, 'search');
  };

  const isSearching = query.trim().length >= 2;
  const autoDetail = auto?.label ? `${auto.label}, from your connection` : 'Found from your connection';

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      panEnabled={false}
      sheetStyle={{ borderTopLeftRadius: 30, borderTopRightRadius: 30 }}
      contentStyle={{ paddingBottom: 18 + keyboardHeight }}
    >
      <View testID="place-picker" className="gap-4">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text className="font-headline text-2xl text-on-surface">Timings for…</Text>
            <Text className="font-body text-sm leading-5 text-on-surface-variant">Sunrise, sunset and festival times change with the city.</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={8} className="h-11 w-11 items-center justify-center rounded-full bg-black/[0.04] active:opacity-60 dark:bg-white/[0.05]">
            <X size={18} color={colors.onSurfaceVariant} />
          </Pressable>
        </View>

        <View className="flex-row items-center gap-3 rounded-2xl border border-black/[0.08] bg-black/[0.04] px-4 py-3 dark:border-white/[0.08] dark:bg-white/[0.05]">
          <Search size={18} color={colors.onSurfaceVariant} />
          <TextInput
            testID="place-search"
            accessibilityLabel="Search a city"
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setNotice(null);
            }}
            placeholder="Search a city"
            placeholderTextColor={colors.onSurfaceVariant}
            autoCorrect={false}
            autoCapitalize="words"
            returnKeyType="search"
            className="flex-1 font-body text-base text-on-surface"
            style={{ paddingVertical: 2 }}
          />
          {status === 'searching' ? <ActivityIndicator size="small" color={colors.onSurfaceVariant} /> : null}
        </View>

        {notice ? <Text testID="place-notice" className="font-body text-sm leading-5 text-on-surface-variant">{notice}</Text> : null}

        <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 16 }} showsVerticalScrollIndicator={false}>
          {isSearching ? (
            status === 'failed' ? (
              <Text className="font-body text-sm leading-5 text-on-surface-variant">Couldn’t search right now. Check your connection, or pick a city below.</Text>
            ) : results.length === 0 && status === 'idle' ? (
              <Text className="font-body text-sm leading-5 text-on-surface-variant">No cities match “{query.trim()}”.</Text>
            ) : (
              <View className="overflow-hidden rounded-[18px] border border-black/[0.05] bg-[rgba(232,225,212,0.5)] dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.5)]">
                {results.map((result, index) => (
                  <Pressable
                    key={result.id}
                    testID={`place-result-${index}`}
                    accessibilityRole="button"
                    accessibilityLabel={[result.name, result.detail].filter(Boolean).join(', ')}
                    onPress={() => pickResult(result)}
                    className={`min-h-[56px] flex-row items-center gap-3 px-4 py-2 active:opacity-60 ${index > 0 ? 'border-t border-black/[0.05] dark:border-white/[0.05]' : ''}`}
                  >
                    <MapPin size={18} color={colors.onSurfaceVariant} />
                    <View className="flex-1">
                      <Text className="font-body-medium text-[15px] text-on-surface">{result.name}</Text>
                      {result.detail ? <Text className="font-body text-xs text-on-surface-variant">{result.detail}</Text> : null}
                    </View>
                  </Pressable>
                ))}
              </View>
            )
          ) : null}

          <Pressable
            testID="place-auto"
            accessibilityRole="button"
            onPress={() => pick(null, 'auto')}
            className="min-h-[52px] flex-row items-center gap-3 rounded-2xl border px-4 py-2 active:opacity-60"
            style={{ borderColor: current === null ? colors.secondaryFixed : 'rgba(127,127,127,0.18)' }}
          >
            <Crosshair size={18} color={colors.secondaryFixed} />
            <View className="flex-1">
              <Text className="font-body-medium text-[15px] text-on-surface">Use where I am</Text>
              <Text className="font-body text-xs text-on-surface-variant">{autoDetail}</Text>
            </View>
          </Pressable>

          {!isSearching && recent.length > 0 ? (
            <PlaceChips title="Recent" places={recent} current={current} testIDPrefix="place-recent" onPick={(p) => pick(p, 'recent')} />
          ) : null}
          {!isSearching ? (
            <PlaceChips title="Popular cities" places={POPULAR_PLACES} current={current} testIDPrefix="place-popular" onPick={(p) => pick(p, 'popular')} />
          ) : null}
        </ScrollView>
      </View>
    </BottomSheet>
  );
}

function PlaceChips({ title, places, current, testIDPrefix, onPick }: {
  title: string;
  places: TimingPlace[];
  current: TimingPlace | null;
  testIDPrefix: string;
  onPick: (place: TimingPlace) => void;
}) {
  const { colors } = useTheme();
  return (
    <View className="gap-2.5">
      <Text className="font-label text-xs uppercase tracking-[2px] text-on-surface-variant">{title}</Text>
      <View className="flex-row flex-wrap gap-2">
        {places.map((place, index) => {
          const isCurrent = samePlace(place, current);
          return (
            <Pressable
              key={`${place.name}-${index}`}
              testID={`${testIDPrefix}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`${placeLabel(place)}, ${timeZoneName(place.timeZone)}`}
              accessibilityState={{ selected: isCurrent }}
              onPress={() => onPick(place)}
              className="min-h-[40px] justify-center rounded-full border px-3.5 active:opacity-60"
              style={{
                borderColor: isCurrent ? colors.secondaryFixed : 'rgba(127,127,127,0.22)',
                backgroundColor: isCurrent ? `${colors.secondaryFixed}22` : 'transparent',
              }}
            >
              <Text className="font-body text-sm text-on-surface">{place.name}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
