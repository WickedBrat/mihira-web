// app/(tabs)/muhurat.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
  Keyboard,
  Platform,
  type ScrollViewInstance,
} from 'react-native';
import { Text } from '@/components/ui/Text';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { CalendarDays, Sparkles } from 'lucide-react-native';
import { MuhuratCard } from '@/features/muhurat/MuhuratCard';
import { MuhuratDateSheet } from '@/features/muhurat/components/MuhuratDateSheet';
import { MuhuratHistoryList } from '@/features/muhurat/components/MuhuratHistoryList';
import { useMuhuratHistory } from '@/features/muhurat/useMuhuratHistory';
import { useUser } from '@/lib/auth';
import type { SavedMuhurat } from '@core/types/muhurat';
import { useMuhurat, type MuhuratRequest } from '@/features/muhurat/useMuhurat';
import { SacredButton } from '@/components/ui/SacredButton';
import { useToast } from '@/components/ui/ToastProvider';
import { PageHero } from '@/components/ui/PageHero';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { layout } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';
import { useTabBarInset } from '@/lib/tabBarInset';
import { useUsage } from '@/lib/usage';
import { recordVowPart } from '@/lib/vow';
import { useSubscription } from '@/lib/subscription';
import { PaywallSheet } from '@/features/billing/PaywallSheet';
import { resolvePaywallUsage } from '@/features/billing/paywallUsage';
import { useIsOffline } from '@/lib/connectivity';
import { analytics } from '@/lib/analytics';
import { scaleFont } from '@/lib/typography';
import { CalendarSegment } from '@/features/muhurat/calendar/CalendarSegment';
import { TimingSegments, type TimingSegment } from '@/features/muhurat/components/TimingSegments';
import { PlaceChip } from '@/features/muhurat/place/PlaceChip';
import { PlacePickerSheet, type PlacePickSource } from '@/features/muhurat/place/PlacePickerSheet';
import { placeLabel, setTimingPlace, useTimingPlace, type TimingPlace } from '@/features/muhurat/place/timingPlace';

type DateField = 'start' | 'end';

function normalizeDate(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12, 0, 0, 0);
}

function formatDateLabel(value: Date) {
  return value.toLocaleDateString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function toApiDate(value: Date) {
  return normalizeDate(value).toISOString();
}

export default function MuhuratScreen() {
  const today = useMemo(() => normalizeDate(new Date()), []);
  const defaultEndDate = useMemo(() => {
    const next = new Date(today);
    next.setDate(next.getDate() + 6);
    return normalizeDate(next);
  }, [today]);
  const { showToast } = useToast();
  // Calendar opens by default; Plan is the event finder as it was.
  const [segment, setSegment] = useState<TimingSegment>('calendar');
  const { isPlus, isLoaded: isSubscriptionLoaded, openCheckout, refreshSubscription } = useSubscription();
  const {
    isAtLimit,
    isLoaded: isUsageLoaded,
    refresh: refreshUsage,
    count: usageCount,
    limit: usageLimit,
    remaining: usageRemaining,
    resetsAt: usageResetsAt,
  } = useUsage('muhurat');
  const [paywallMode, setPaywallMode] = useState<'blocked' | null>(null);
  // "Find" was tapped while offline: no request was made and no free use was counted.
  const isOffline = useIsOffline();
  const [isOfflineFind, setIsOfflineFind] = useState(false);
  const [eventDescription, setEventDescription] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [request, setRequest] = useState<MuhuratRequest | null>(null);
  const [activeDateField, setActiveDateField] = useState<DateField>('start');
  const [isIosDateSheetOpen, setIsIosDateSheetOpen] = useState(false);
  const [iosPickerValue, setIosPickerValue] = useState(today);
  const { rankedWindows, recommendation, confidence, suggestion, reasoning, warnings, festivalNote, location, isLoading, errorKind, limitReached, retry } = useMuhurat(request);
  // Past searches: a saved result opened from the list replaces the live one until the next search.
  const { items: savedSearches, refresh: refreshSavedSearches, prepend: prependSavedSearch } = useMuhuratHistory();
  const [viewingSaved, setViewingSaved] = useState<SavedMuhurat | null>(null);
  // The city timings are worked out for (Calendar, day view and Plan); null: where the person is.
  const timingPlace = useTimingPlace();
  const [isPlaceSheetOpen, setIsPlaceSheetOpen] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const tabBarInset = useTabBarInset();
  const resultY = useRef(0);
  const { user } = useUser();
  // The request that was last seen loading, and the one already added to Past searches: a request
  // is added once, and only after its own answer (not the render that still shows the last one).
  const loadingFor = useRef<MuhuratRequest | null>(null);
  const addedFor = useRef<MuhuratRequest | null>(null);

  // A saved result never stays open across accounts.
  useEffect(() => {
    setViewingSaved(null);
  }, [user?.id]);

  // A plan marked on the Calendar (or in a day view) opens as a saved result in Plan.
  const openSavedPlan = useCallback((item: SavedMuhurat) => {
    setIsOfflineFind(false);
    setSegment('plan');
    setViewingSaved(item);
    // After Plan has laid out its result card.
    setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(resultY.current - 16, 0), animated: true }), 250);
  }, []);

  // /muhurat?saved=<id>, from a day view's plan.
  const { saved: savedParam } = useLocalSearchParams<{ saved?: string }>();
  useEffect(() => {
    if (!savedParam) return;
    const item = savedSearches.find((s) => s.id === savedParam);
    if (!item) return;
    openSavedPlan(item);
    router.setParams({ saved: undefined });
  }, [openSavedPlan, savedParam, savedSearches]);

  useEffect(() => {
    if (isLoading) {
      loadingFor.current = request;
      return;
    }
    if (!request || loadingFor.current !== request || addedFor.current === request) return;
    if (errorKind || limitReached || !(recommendation || rankedWindows.length)) return;
    addedFor.current = request;
    // A live answer always shows, even if a saved one was opened while it loaded.
    setViewingSaved(null);
    // The server saves it too; this shows it at once, and the next refresh brings the server's copy.
    prependSavedSearch({
      id: `local-${Date.now()}`,
      eventDescription: request.eventDescription,
      startDate: request.startDate,
      endDate: request.endDate,
      createdAt: new Date().toISOString(),
      result: { rankedWindows, recommendation, confidence, suggestion, reasoning, warnings, festivalNote, location },
    });
  }, [confidence, errorKind, festivalNote, isLoading, limitReached, location, prependSavedSearch, rankedWindows, reasoning, recommendation, request, suggestion, warnings]);

  // The server counts free muhurat searches: re-read the count after each answer, and show the
  // paywall when the server says the limit is reached.
  useEffect(() => {
    if (!request || isLoading) return;
    void refreshUsage();
    // A timing result is part of the Growth vow.
    if (!errorKind && !limitReached && (recommendation || rankedWindows.length)) {
      void recordVowPart('timing').catch(() => {});
    }
    if (limitReached) {
      analytics.paywallShown({ feature: 'muhurat', mode: 'blocked' });
      setPaywallMode('blocked');
    }
  }, [errorKind, isLoading, limitReached, rankedWindows.length, recommendation, refreshUsage, request]);

  // The 429's own numbers first, then GET /api/usage, then LIMITS.
  const paywallUsage = useMemo(
    () =>
      resolvePaywallUsage('muhurat', limitReached, {
        count: usageCount,
        limit: usageLimit,
        remaining: usageRemaining,
        resetsAt: usageResetsAt,
      }),
    [limitReached, usageCount, usageLimit, usageRemaining, usageResetsAt],
  );

  const { colors } = useTheme();

  useFocusEffect(
    useCallback(() => {
      void refreshSubscription();
      void refreshSavedSearches();
    }, [refreshSavedSearches, refreshSubscription])
  );

  const applyDateSelection = (field: DateField, nextValue: Date) => {
    const normalized = normalizeDate(nextValue);

    if (field === 'start') {
      setStartDate(normalized);
      if (normalized.getTime() > endDate.getTime()) {
        setEndDate(normalized);
      }
      return;
    }

    setEndDate(normalized);
    if (normalized.getTime() < startDate.getTime()) {
      setStartDate(normalized);
    }
  };

  const openDatePicker = (field: DateField) => {
    Keyboard.dismiss();
    const currentValue = field === 'start' ? startDate : endDate;

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: currentValue,
        mode: 'date',
        minimumDate: today,
        onChange: (event, pickedDate) => {
          if (event.type !== 'set' || !pickedDate) return;
          applyDateSelection(field, pickedDate);
        },
      });
      return;
    }

    setActiveDateField(field);
    setIosPickerValue(currentValue);
    setIsIosDateSheetOpen(true);
  };

  const runQuery = () => {
    const trimmedEvent = eventDescription.trim();
    if (!trimmedEvent) return;
    const dateRangeDays = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    analytics.muhuratQueried({ event_description_length: trimmedEvent.length, date_range_days: dateRangeDays });
    setViewingSaved(null);
    setRequest({
      eventDescription: trimmedEvent,
      startDate: toApiDate(startDate),
      endDate: toApiDate(endDate),
      place: timingPlace.place,
    });
  };

  const pickPlace = (place: TimingPlace | null, source: PlacePickSource) => {
    setIsPlaceSheetOpen(false);
    analytics.timingPlaceChanged({
      place: place ? placeLabel(place) : 'where_i_am',
      time_zone: place?.timeZone ?? null,
      source,
      segment,
    });
    void setTimingPlace(place);
  };

  const handleFindMuhurat = async () => {
    const trimmedEvent = eventDescription.trim();

    if (!trimmedEvent) {
      showToast({
        type: 'error',
        title: 'Describe the event',
        message: 'Tell Mihira what you’re trying to time.',
      });
      return;
    }

    if (isOffline) {
      setViewingSaved(null);
      setIsOfflineFind(true);
      return;
    }
    setIsOfflineFind(false);

    if (!isPlus && isAtLimit) {
      analytics.paywallShown({ feature: 'muhurat', mode: 'blocked' });
      setPaywallMode('blocked');
      return;
    }

    runQuery();
  };

  return (
    <View className="flex-1">
      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerStyle={{
          paddingTop: 54,
          paddingHorizontal: layout.screenPaddingX,
          paddingBottom: 196 + tabBarInset,
          gap: 22,
        }}
        showsVerticalScrollIndicator={false}
      >
        <PageHero
          meta="Auspicious Timing"
          title="Sacred Timing"
          subtitle={
            segment === 'calendar'
              ? 'Festivals, vrats and the days that favour you, for the city you choose.'
              : 'Describe what you’re planning and scan a date range for the most supportive windows.'
          }
          style={{ paddingBottom: 24 }}
          titleStyle={{ fontSize: scaleFont(38), lineHeight: scaleFont(47) }}
          subtitleStyle={{ lineHeight: scaleFont(22) }}
          subtitleMaxWidth={360}
        />

        {/* Pulled up into the hero so it reads as part of the subtitle, not its own block. */}
        <View style={{ marginTop: -30 }}>
          <PlaceChip place={timingPlace.place} auto={timingPlace.auto} onPress={() => setIsPlaceSheetOpen(true)} />
        </View>

        <TimingSegments value={segment} onChange={setSegment} />

        {segment === 'calendar' ? <CalendarSegment plans={savedSearches} onOpenPlan={(plan) => openSavedPlan(plan.item)} /> : null}

        {segment === 'plan' ? (
        <>
        <View className="gap-4 rounded-[24px] border border-black/[0.05] bg-[rgba(232,225,212,0.62)] p-6 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]">
          <View className="flex-row items-center gap-2">
            <Sparkles size={16} color={colors.secondaryFixed} />
            <Text className="font-label text-xs uppercase tracking-[2px] text-secondary-fixed">Your Intention</Text>
          </View>

          <TextInput
            value={eventDescription}
            onChangeText={setEventDescription}
            placeholder="Describe the event or decision you want help timing. Example: I need the best window for a difficult conversation with my co-founder."
            placeholderTextColor={`${colors.onSurfaceVariant}B8`}
            multiline
            textAlignVertical="top"
            selectionColor={colors.primary}
            className="min-h-[126px] rounded-2xl border border-outline-variant/25 bg-[rgba(240,234,222,0.55)] px-5 py-4 font-body text-base leading-[24px] text-on-surface dark:bg-[rgba(14,14,14,0.45)]"
          />

          <Text className="font-label text-xs uppercase tracking-[2px] text-on-surface-variant">Date Range</Text>
          <View className="flex-row gap-3.5">
            <Pressable
              onPress={() => openDatePicker('start')}
              className="flex-1 flex-row items-start gap-2.5 rounded-2xl border border-outline-variant/25 bg-[rgba(240,234,222,0.55)] px-2.5 py-3.5 active:border-secondary-fixed/45 dark:bg-[rgba(14,14,14,0.45)]"
            >
              <CalendarDays size={16} color={colors.secondaryFixed} />
              <View className="flex-1 gap-[3px]">
                <Text className="font-label text-[10px] uppercase tracking-[1.5px] text-on-surface-variant">Start</Text>
                <Text className="font-body-medium text-sm text-on-surface">{formatDateLabel(startDate)}</Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => openDatePicker('end')}
              className="flex-1 flex-row items-start gap-2.5 rounded-2xl border border-outline-variant/25 bg-[rgba(240,234,222,0.55)] px-2.5 py-3.5 active:border-secondary-fixed/45 dark:bg-[rgba(14,14,14,0.45)]"
            >
              <CalendarDays size={16} color={colors.secondaryFixed} />
              <View className="flex-1 gap-[3px]">
                <Text className="font-label text-[10px] uppercase tracking-[1.5px] text-on-surface-variant">End</Text>
                <Text className="font-body-medium text-sm text-on-surface">{formatDateLabel(endDate)}</Text>
              </View>
            </Pressable>
          </View>

          <SacredButton
            label="Find Best Windows"
            onPress={
              (!isSubscriptionLoaded || !isUsageLoaded)
                ? () => {}
                : () => {
                    void handleFindMuhurat();
                  }
            }
            fullWidth
            style={{ marginTop: 4 }}
          />
        </View>

        <View onLayout={(e) => { resultY.current = e.nativeEvent.layout.y; }}>
          {viewingSaved ? (
            <MuhuratCard
              hasRequested
              recommendation={viewingSaved.result.recommendation}
              confidence={viewingSaved.result.confidence ?? null}
              suggestion={viewingSaved.result.suggestion}
              reasoning={viewingSaved.result.reasoning}
              warnings={viewingSaved.result.warnings ?? null}
              festivalNote={viewingSaved.result.festivalNote ?? null}
              locationLabel={viewingSaved.result.location?.label ?? null}
              timeZone={viewingSaved.result.location?.timeZone ?? null}
              rankedWindows={viewingSaved.result.rankedWindows ?? []}
              isLoading={false}
              errorKind={null}
              onRetry={() => {}}
              savedAt={viewingSaved.createdAt}
            />
          ) : (
            <MuhuratCard
              hasRequested={Boolean(request)}
              recommendation={recommendation}
              confidence={confidence}
              suggestion={suggestion}
              reasoning={reasoning}
              warnings={warnings}
              festivalNote={festivalNote}
              locationLabel={location?.label ?? null}
              timeZone={location?.timeZone ?? null}
              rankedWindows={rankedWindows}
              isLoading={isLoading && !isOfflineFind}
              errorKind={isOfflineFind ? 'offline' : errorKind}
              onRetry={
                isOfflineFind
                  ? () => {
                      void handleFindMuhurat();
                    }
                  : retry
              }
            />
          )}
        </View>

        <MuhuratHistoryList
          items={savedSearches}
          onSelect={(item) => {
            setIsOfflineFind(false);
            setViewingSaved(item);
            scrollRef.current?.scrollTo({ y: Math.max(resultY.current - 16, 0), animated: true });
          }}
        />
        </>
        ) : null}
      </ScrollView>

      <PlacePickerSheet
        visible={isPlaceSheetOpen}
        current={timingPlace.place}
        recent={timingPlace.recent}
        auto={timingPlace.auto}
        onClose={() => setIsPlaceSheetOpen(false)}
        onPick={pickPlace}
      />

      <MuhuratDateSheet
        visible={isIosDateSheetOpen}
        title={activeDateField === 'start' ? 'Start Date' : 'End Date'}
        value={iosPickerValue}
        minimumDate={today}
        onChange={setIosPickerValue}
        onClose={() => setIsIosDateSheetOpen(false)}
        onConfirm={() => {
          applyDateSelection(activeDateField, iosPickerValue);
          setIsIosDateSheetOpen(false);
        }}
      />

      <PaywallSheet
        visible={paywallMode !== null}
        feature="muhurat"
        mode="blocked"
        usage={paywallUsage}
        onClose={() => {
          analytics.paywallDismissed({ feature: 'muhurat', mode: 'blocked' });
          setPaywallMode(null);
        }}
        onUpgrade={() => {
          analytics.paywallUpgradeTapped({ feature: 'muhurat' });
          setPaywallMode(null);
          openCheckout('muhurat');
        }}
      />
    </View>
  );
}
