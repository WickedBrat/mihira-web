// features/muhurat/components/MuhuratHistoryList.tsx
// "Past searches" on the Muhurat tab: the signed-in user's saved results, newest first.
import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight, History } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import type { SavedMuhurat } from '@core/types/muhurat';

interface Props {
  items: SavedMuhurat[];
  onSelect: (item: SavedMuhurat) => void;
}

/**
 * "2027-03-01" → "Mar 1" (or "Mar 1, 2027" when asked), read as a calendar date, not UTC midnight.
 * A full date-time (a just-finished search's request dates) is read as the phone's own day.
 */
function formatDay(isoDate: string, withYear = false): string {
  let day: Date;
  if (isoDate.length > 10) {
    day = new Date(isoDate);
  } else {
    const [y, m, d] = isoDate.split('-').map(Number);
    day = new Date(y, m - 1, d);
  }
  return day.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}

export function formatSavedDate(createdAt: string): string {
  return new Date(createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function MuhuratHistoryList({ items, onSelect }: Props) {
  const { colors } = useTheme();
  if (items.length === 0) return null;

  return (
    <View className="gap-3 rounded-[24px] border border-black/[0.05] bg-[rgba(232,225,212,0.62)] p-6 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]">
      <View className="flex-row items-center gap-2">
        <History size={16} color={colors.secondaryFixed} />
        <Text className="font-label text-xs uppercase tracking-[2px] text-secondary-fixed">Past searches</Text>
      </View>

      {items.map((item) => (
        <Pressable
          key={item.id}
          onPress={() => onSelect(item)}
          accessibilityRole="button"
          accessibilityLabel={`Open saved search: ${item.eventDescription}`}
          className="flex-row items-center gap-3 rounded-2xl border border-outline-variant/25 bg-[rgba(240,234,222,0.55)] px-4 py-3 active:border-secondary-fixed/45 dark:bg-[rgba(14,14,14,0.45)]"
        >
          <View className="flex-1 gap-1">
            <Text numberOfLines={1} className="font-body-medium text-sm text-on-surface">
              {item.eventDescription}
            </Text>
            <Text className="font-label text-[11px] tracking-[0.5px] text-on-surface-variant">
              {formatDay(item.startDate)} – {formatDay(item.endDate, true)} · Saved {formatSavedDate(item.createdAt)}
            </Text>
          </View>
          <ChevronRight size={16} color={colors.onSurfaceVariant} />
        </Pressable>
      ))}
    </View>
  );
}
