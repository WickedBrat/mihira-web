// Gurukul shows the vow alongside the courses (F6 + F7): its name and count, and what keeping it
// opens (a special badge and The Steady Mind).

import React from 'react';
import { View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { getVow } from '@/lib/onboardingNewStore';
import type { VowStatus } from '@/lib/vow';
import { useGurukulPalette } from '@/features/gurukul/GurukulScreenShell';

export function VowStrip({ status }: { status: VowStatus }) {
  const { badge, body, goldTint, goldBorder } = useGurukulPalette();
  const vow = getVow(status.vow);
  return (
    <View testID="gurukul-vow" className="mt-5 flex-row items-center gap-3 rounded-2xl border px-4 py-3" style={{ backgroundColor: goldTint, borderColor: goldBorder }}>
      <vow.icon size={20} color={badge} strokeWidth={1.75} />
      <View className="flex-1">
        <Text testID="gurukul-vow-count" className="font-body-medium text-sm text-on-surface">
          {vow.name} · {status.kept ? 'kept' : `${status.count} of ${status.length} days`}
        </Text>
        <Text className="mt-0.5 font-body text-xs leading-5" style={{ color: body }}>
          {status.everKept
            ? 'Your kept vow opened The Steady Mind and a special badge.'
            : 'Keep it to open The Steady Mind and a special badge.'}
        </Text>
      </View>
      {status.everKept ? <Sparkles size={16} color={badge} /> : null}
    </View>
  );
}
