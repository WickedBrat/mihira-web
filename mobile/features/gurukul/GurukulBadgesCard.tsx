import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme-context';
import { BadgeShelf } from '@/features/gurukul/Badges';
import { badgeViews, useGurukulProgress } from '@/features/gurukul/useGurukulProgress';

/** Profile: Gurukul badges (F7), next to the vow card. */
export function GurukulBadgesCard({ vowKept }: { vowKept: boolean }) {
  const { colors } = useTheme();
  const { isSignedIn } = useAuth();
  const { progress, completedCount } = useGurukulProgress();
  const badges = badgeViews(progress, vowKept);

  return (
    <View className="gap-2.5" testID="gurukul-badges-card">
      <Text className="mb-0.5 px-1 font-label text-[12px] uppercase tracking-[1.5px] text-on-surface-variant">Gurukul badges</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open Gurukul"
        onPress={() => router.push('/gurukul')}
        className="gap-3 rounded-[18px] border border-black/[0.06] bg-[rgba(232,225,212,0.62)] p-3.5 active:opacity-80 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]"
      >
        <View className="flex-row items-center justify-between">
          <Text testID="gurukul-badges-count" className="font-body-medium text-base text-on-surface">
            {badges.length} {badges.length === 1 ? 'badge' : 'badges'} · {completedCount} {completedCount === 1 ? 'lesson' : 'lessons'}
          </Text>
          <ChevronRight size={16} color={colors.onSurfaceVariant} />
        </View>
        <BadgeShelf badges={badges} signedIn={Boolean(isSignedIn)} limit={10} testID="profile-badge-shelf" />
      </Pressable>
    </View>
  );
}
