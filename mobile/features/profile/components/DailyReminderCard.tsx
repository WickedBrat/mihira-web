import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Switch, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Bell, CalendarHeart } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { useTheme } from '@/lib/theme-context';
import { formatMinutesAsClock } from '@/lib/onboardingNewStore';
import type { DailyReminderSetting } from '@/lib/dailyReminder';

interface DailyReminderCardProps {
  setting: DailyReminderSetting;
  onChangeEnabled: (enabled: boolean) => void;
  onChangeMinutes: (minutes: number) => void;
  /** iOS: open the time sheet (rendered by the screen, outside the scroll view). */
  onOpenIosTimeSheet: () => void;
  /** Sacred-day reminders (the evening before each sacred day); on by default. */
  sacredDaysEnabled?: boolean;
  onChangeSacredDaysEnabled?: (enabled: boolean) => void;
}

export function minutesToDate(minutes: number): Date {
  const date = new Date();
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
}

export function dateToMinutes(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function DailyReminderCard({
  setting,
  onChangeEnabled,
  onChangeMinutes,
  onOpenIosTimeSheet,
  sacredDaysEnabled,
  onChangeSacredDaysEnabled,
}: DailyReminderCardProps) {
  const { colors } = useTheme();

  const openTimePicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: minutesToDate(setting.minutes),
        mode: 'time',
        onChange: (event, picked) => {
          if (event.type !== 'set' || !picked) return;
          onChangeMinutes(dateToMinutes(picked));
        },
      });
      return;
    }
    onOpenIosTimeSheet();
  };

  return (
    <View className="gap-2.5">
      <Text className="mb-0.5 px-1 font-label text-[12px] uppercase tracking-[1.5px] text-on-surface-variant">
        Reminders
      </Text>
      <View className="gap-3 rounded-[18px] border border-black/[0.06] bg-[rgba(232,225,212,0.62)] p-3.5 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]">
        <View className="flex-row items-center gap-3.5">
          <View
            className="h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${colors.primary}18` }}
          >
            <Bell size={17} color={colors.primaryFixed} />
          </View>
          <View className="flex-1 gap-[3px]">
            <Text className="font-label text-[10px] uppercase tracking-wide text-on-surface-variant">Daily reminder</Text>
            <Text className="font-body-medium text-base tracking-wide text-on-surface">
              {setting.enabled ? 'On' : 'Off'}
            </Text>
          </View>
          <Switch
            testID="daily-reminder-switch"
            accessibilityLabel="Daily reminder"
            value={setting.enabled}
            onValueChange={onChangeEnabled}
            trackColor={{ false: `${colors.outlineVariant}88`, true: colors.primary }}
          />
        </View>

        {setting.enabled ? (
          <Pressable
            testID="daily-reminder-time"
            accessibilityRole="button"
            accessibilityLabel={`Reminder time ${formatMinutesAsClock(setting.minutes)}`}
            onPress={openTimePicker}
            className="flex-row items-center justify-between rounded-2xl bg-black/[0.04] px-3 py-3 dark:bg-white/[0.04]"
          >
            <Text className="font-label text-[10px] uppercase tracking-wide text-on-surface-variant">Time</Text>
            <Text className="font-body-medium tracking-wide text-on-surface">{formatMinutesAsClock(setting.minutes)}</Text>
          </Pressable>
        ) : null}

        {onChangeSacredDaysEnabled ? (
          <View className="flex-row items-center gap-3.5 border-t border-black/[0.06] pt-3 dark:border-white/[0.05]">
            <View
              className="h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${colors.primary}18` }}
            >
              <CalendarHeart size={17} color={colors.primaryFixed} />
            </View>
            <View className="flex-1 gap-[3px]">
              <Text className="font-label text-[10px] uppercase tracking-wide text-on-surface-variant">Sacred days</Text>
              <Text className="font-body text-[14px] leading-[20px] text-on-surface-variant">
                The evening before, at 7:00 PM
              </Text>
            </View>
            <Switch
              testID="sacred-day-switch"
              accessibilityLabel="Sacred-day reminders"
              value={sacredDaysEnabled ?? true}
              onValueChange={onChangeSacredDaysEnabled}
              trackColor={{ false: `${colors.outlineVariant}88`, true: colors.primary }}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

interface DailyReminderTimeSheetProps {
  visible: boolean;
  minutes: number;
  onClose: () => void;
  onConfirm: (minutes: number) => void;
}

/** iOS bottom-sheet time picker (Android uses DateTimePickerAndroid from the card). */
export function DailyReminderTimeSheet({ visible, minutes, onClose, onConfirm }: DailyReminderTimeSheetProps) {
  const [value, setValue] = useState(() => minutesToDate(minutes));

  useEffect(() => {
    if (visible) setValue(minutesToDate(minutes));
  }, [minutes, visible]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      panEnabled={false}
      sheetStyle={{ borderTopLeftRadius: 30, borderTopRightRadius: 30 }}
      contentStyle={{ paddingBottom: 18 }}
    >
      <View className="mb-3.5 flex-row items-center justify-between">
        <Pressable onPress={onClose}>
          <Text className="font-label text-sm text-primary-fixed">Cancel</Text>
        </Pressable>
        <Text className="font-headline text-lg tracking-[-0.2px] text-on-surface">Reminder Time</Text>
        <Pressable onPress={() => onConfirm(dateToMinutes(value))}>
          <Text className="font-label text-sm text-primary-fixed">Done</Text>
        </Pressable>
      </View>
      <DateTimePicker
        mode="time"
        display="spinner"
        value={value}
        onChange={(_, next) => {
          if (next) setValue(next);
        }}
        style={{ alignSelf: 'stretch' }}
      />
    </BottomSheet>
  );
}
