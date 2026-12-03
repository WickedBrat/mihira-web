import React from 'react';
import {
  Pressable,
  View,
} from 'react-native';
import { PencilLine } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import type { ProfileData } from '@/features/profile/useProfile';
import { PROFILE_FIELDS, type ProfileFieldId } from '@/features/profile/constants';
import { useTheme } from '@/lib/theme-context';
import type { MoonProfile } from '@core/vedic/moonProfile';

interface ProfileFieldsProps {
  profile: Pick<ProfileData, 'name' | 'birth_dt' | 'birth_place'>;
  moonProfile: MoonProfile | null;
  /** Opens the editor for a field. Without it the rows are read-only (signed out). */
  onEditField?: (id: ProfileFieldId) => void;
}

export function ProfileFields({ profile, moonProfile, onEditField }: ProfileFieldsProps) {
  const { colors } = useTheme();

  return (
    <View className="gap-2.5">

      {moonProfile ? (
        <View className="rounded-[18px] mb-2 border border-black/[0.06] bg-[rgba(232,225,212,0.62)] p-4 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]">
          <Text className="mb-3 px-1 font-label text-[10px] uppercase tracking-wide text-on-surface-variant">
            Cosmic Signature
          </Text>
          <View className="flex-row gap-3">
            <View className="flex-1 rounded-2xl bg-black/[0.04] px-3 py-3 dark:bg-white/[0.04]">
              <Text className="font-label text-[10px] uppercase tracking-wide text-on-surface-variant">Nakshatra</Text>
              <Text className="mt-1 font-body-medium tracking-wide text-on-surface">{moonProfile.nakshatra}</Text>
            </View>
            <View className="flex-1 rounded-2xl bg-black/[0.04] px-3 py-3 dark:bg-white/[0.04]">
              <Text className="font-label text-[10px] uppercase tracking-wide text-on-surface-variant">Rashi</Text>
              <Text className="mt-1 font-body-medium tracking-wide text-on-surface">{moonProfile.rashi}</Text>
            </View>
          </View>
        </View>
      ) : null}
      <Text className="mb-0.5 px-1 font-label text-[12px] uppercase tracking-[1.5px] text-on-surface-variant">
        Your Details
      </Text>
      {PROFILE_FIELDS.map(({ id, label, placeholder, icon: Icon }) => {
        const value = profile[id];
        return (
          <Pressable
            key={id}
            onPress={onEditField ? () => onEditField(id) : undefined}
            disabled={!onEditField}
            accessibilityRole={onEditField ? 'button' : undefined}
            accessibilityLabel={onEditField ? `Edit ${label}` : undefined}
            className="flex-row items-center gap-3.5 rounded-[18px] border border-black/[0.06] bg-[rgba(232,225,212,0.62)] p-3.5 active:opacity-70 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.62)]"
          >
            <View
              className="h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${colors.primary}18` }}
            >
              <Icon size={17} color={colors.primaryFixed} />
            </View>
            <View className="flex-1 gap-[3px]">
              <Text className="font-label text-[10px] uppercase tracking-wide text-on-surface-variant">{label}</Text>
              {value ? (
                <Text className="font-body-medium text-base tracking-wide text-on-surface">{value}</Text>
              ) : (
                <Text className="font-body italic text-outline">{placeholder}</Text>
              )}
            </View>
            {onEditField ? <PencilLine size={16} color={colors.onSurfaceVariant} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
