// features/billing/PaywallSheet.tsx
import React from 'react';
import {
  Pressable,
  View,
} from 'react-native';
import { Text } from '@/components/ui/Text';
import { Zap, X } from 'lucide-react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { SacredButton } from '@/components/ui/SacredButton';
import { useTheme } from '@/lib/theme-context';
import type { Feature } from '@/lib/usage';
import { paywallCopy, resolvePaywallUsage, type PaywallUsage } from './paywallUsage';

interface PaywallSheetProps {
  visible: boolean;
  feature: Feature;
  /** Warning = 1 remaining (non-blocking). Blocked = limit reached (blocking). */
  mode: 'warning' | 'blocked';
  onClose: () => void;
  onUpgrade: () => void;
  /** Called only in warning mode — user dismisses and proceeds */
  onProceed?: () => void;
  /** The server's count and reset date (resolvePaywallUsage). Falls back to LIMITS when absent. */
  usage?: PaywallUsage | null;
}

const FEATURE_LABEL: Record<Feature, string> = {
  muhurat: 'Sacred Timing reading',
  ask: 'Guidance session',
};

const FEATURE_LABEL_PLURAL: Record<Feature, string> = {
  muhurat: 'Sacred Timing readings',
  ask: 'Guidance sessions',
};

export function PaywallSheet({
  visible,
  feature,
  mode,
  onClose,
  onUpgrade,
  onProceed,
  usage,
}: PaywallSheetProps) {
  const resolved = usage ?? resolvePaywallUsage(feature);
  const limit = resolved.limit;
  const label = FEATURE_LABEL[feature];
  const labelPlural = FEATURE_LABEL_PLURAL[feature];
  const copy = paywallCopy(mode, resolved, label, labelPlural);
  const { colors } = useTheme();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      sheetStyle={{ borderTopLeftRadius: 34, borderTopRightRadius: 34 }}
      panEnabled={mode !== 'blocked'}
    >
      <View className="mb-5 flex-row items-center justify-between">
        <View className="h-11 w-11 items-center justify-center rounded-full border border-[rgba(255,149,0,0.13)] bg-[rgba(255,149,0,0.09)]">
          <Zap size={22} color={colors.secondaryFixed} />
        </View>
        <Pressable
          className="h-9 w-9 items-center justify-center rounded-full border border-outline-variant/20 bg-surface-container-low"
          onPress={onClose}
        >
          <X size={18} color={colors.onSurfaceVariant} />
        </Pressable>
      </View>

      <UsageBadge text={copy.badge} />
      <Text className="mb-2.5 font-headline text-2xl tracking-[-0.3px] text-on-surface">{copy.title}</Text>
      <Text className="mb-5 font-body text-sm leading-[23px] text-on-surface-variant">{copy.body}</Text>

      {mode === 'warning' ? (
        <>

          <View className="mb-5 gap-2.5">
            <PlanFeatureRow label={`${limit} ${labelPlural}/month`} isFree />
            <PlanFeatureRow label={`Unlimited ${labelPlural}`} isFree={false} />
          </View>

          <SacredButton label="Upgrade to Plus for $9.99/mo" onPress={onUpgrade} style={{ marginBottom: 12 }} />
          <Pressable className="items-center py-2.5" onPress={onProceed ?? onClose}>
            <Text className="font-body text-sm text-on-surface-variant">Use my last free {label}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <View className="mb-6 gap-3">
            <FeatureItem text={`Unlimited ${labelPlural}`} />
            <FeatureItem text="Daily alignment and sacred-day guidance" />
            <FeatureItem text="Early access to new features" />
          </View>

          <SacredButton label="Upgrade to Plus for $9.99/mo" onPress={onUpgrade} style={{ marginBottom: 12 }} />
          <Pressable className="items-center py-2.5" onPress={onClose}>
            <Text className="font-body text-sm text-on-surface-variant">Maybe later</Text>
          </Pressable>
        </>
      )}
    </BottomSheet>
  );
}

function UsageBadge({ text }: { text: string }) {
  return (
    <View className="mb-3 self-start rounded-full bg-on-surface-variant/10 px-3 py-1">
      <Text className="font-label text-[11px] uppercase tracking-[1.2px] text-on-surface-variant">{text}</Text>
    </View>
  );
}

function PlanFeatureRow({ label, isFree }: { label: string; isFree: boolean }) {
  return (
    <View className="flex-row items-center gap-3 rounded-[14px] border border-black/[0.04] bg-surface-container-low p-3.5 dark:border-white/[0.04]">
      <View className={`rounded-md px-2 py-[3px] ${isFree ? 'bg-on-surface-variant/10' : 'bg-primary/15'}`}>
        <Text className={`font-label text-[10px] tracking-[1.2px] ${isFree ? 'text-on-surface-variant' : 'text-primary-fixed'}`}>
          {isFree ? 'FREE' : 'PLUS'}
        </Text>
      </View>
      <Text className="flex-1 font-body-medium text-sm text-on-surface">{label}</Text>
    </View>
  );
}

function FeatureItem({ text }: { text: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-1.5 w-1.5 rounded-full bg-primary" />
      <Text className="font-body text-sm text-on-surface-variant">{text}</Text>
    </View>
  );
}
