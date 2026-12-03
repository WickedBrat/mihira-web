// Gurukul badges (F7 decision 4): one per completed lesson, a bigger one per finished course, and a
// special one for a kept vow. Permanent once the account awards them; until then they show as
// "to keep" (signed out: sign in to keep) or "on the way" (signed in, not yet synced).

import React from 'react';
import { View } from 'react-native';
import { Award, Sparkles } from 'lucide-react-native';
import { badgeTitle, getLesson } from '@core/gurukul/catalog';
import { Text } from '@/components/ui/Text';
import { CourseIcon, courseAccent } from '@/features/gurukul/courseStyle';
import { useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';
import type { BadgeView } from '@/features/gurukul/useGurukulProgress';

const VOW_ACCENT = '#c9a227';

function badgeCourse(badge: BadgeView): string | null {
  const id = badge.id.slice(badge.id.indexOf(':') + 1);
  if (badge.kind === 'course') return id;
  if (badge.kind === 'lesson') return getLesson(id)?.course_id ?? null;
  return null;
}

export function BadgeMedal({ badge, size = 'small' }: { badge: BadgeView; size?: 'small' | 'large' }) {
  const big = badge.kind !== 'lesson' || size === 'large';
  const courseId = badgeCourse(badge);
  const accent = badge.kind === 'vow' ? VOW_ACCENT : courseAccent(courseId ?? '');
  const dimension = big ? 56 : 40;
  return (
    <View
      testID={`badge-${badge.id}`}
      accessibilityLabel={`${badgeTitle(badge.id)} badge${badge.kept ? '' : ', not kept yet'}`}
      className="items-center justify-center rounded-full border-2"
      style={{
        width: dimension,
        height: dimension,
        borderColor: badge.kept ? accent : `${accent}66`,
        backgroundColor: `${accent}${badge.kept ? '24' : '0F'}`,
        borderStyle: badge.kept ? 'solid' : 'dashed',
      }}
    >
      {badge.kind === 'vow' ? <Sparkles size={big ? 24 : 18} color={accent} /> : null}
      {badge.kind === 'course' && courseId ? <CourseIcon courseId={courseId} size={big ? 44 : 30} /> : null}
      {badge.kind === 'lesson' ? <Award size={big ? 24 : 18} color={accent} /> : null}
    </View>
  );
}

interface ShelfProps {
  badges: BadgeView[];
  signedIn: boolean;
  /** Show at most this many (the rest are counted). */
  limit?: number;
  testID?: string;
}

/** A wrap of badges: course and vow badges first (bigger), then lessons. */
export function BadgeShelf({ badges, signedIn, limit = 12, testID = 'badge-shelf' }: ShelfProps) {
  const { body } = useGurukulPalette();
  const unkept = badges.filter((b) => !b.kept).length;
  if (!badges.length) {
    return (
      <Text testID={`${testID}-empty`} className="font-body text-sm leading-6" style={{ color: body }}>
        Finish a lesson to earn your first badge. Finish a whole course for a bigger one.
      </Text>
    );
  }
  return (
    <View testID={testID}>
      <View className="flex-row flex-wrap items-center gap-2.5">
        {badges.slice(0, limit).map((b) => <BadgeMedal key={b.id} badge={b} />)}
        {badges.length > limit ? (
          <Text className="font-label text-xs text-on-surface-variant">+{badges.length - limit}</Text>
        ) : null}
      </View>
      {unkept ? (
        <Text testID={`${testID}-unkept`} className="mt-3 font-body text-xs text-on-surface-variant">
          {signedIn
            ? `${unkept} ${unkept === 1 ? 'badge is' : 'badges are'} on the way to your account.`
            : `Sign in to keep ${unkept === 1 ? 'this badge' : `these ${unkept} badges`}.`}
        </Text>
      ) : null}
    </View>
  );
}
