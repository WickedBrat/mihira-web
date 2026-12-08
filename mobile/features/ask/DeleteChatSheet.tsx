// Confirms deleting a chat: the current one (Guidance › menu) or a past one.
import React from 'react';
import { Pressable, View } from 'react-native';
import { X } from 'lucide-react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { SacredButton } from '@/components/ui/SacredButton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';

interface DeleteChatSheetProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteChatSheet({ visible, onClose, onConfirm }: DeleteChatSheetProps) {
  const { colors } = useTheme();
  return (
    <BottomSheet visible={visible} onClose={onClose} sheetStyle={{ borderTopLeftRadius: 34, borderTopRightRadius: 34 }} panEnabled>
      <View className="mb-6 flex-row items-start justify-between gap-4">
        <View className="flex-1 gap-1">
          <Text className="font-headline text-2xl tracking-[-0.3px] text-on-surface">Delete this chat?</Text>
          <Text className="font-body text-sm leading-[23px] text-on-surface-variant">
            Its questions and answers are removed from this phone and your account. Passages you saved stay saved.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="h-9 w-9 items-center justify-center rounded-full border border-outline-variant/20 bg-surface-container-low"
          onPress={onClose}
        >
          <X size={18} color={colors.onSurfaceVariant} />
        </Pressable>
      </View>
      <SacredButton label="Delete chat" onPress={onConfirm} style={{ marginBottom: 12 }} />
      <Pressable className="items-center py-2.5" onPress={onClose}>
        <Text className="font-body text-sm text-on-surface-variant">Cancel</Text>
      </Pressable>
    </BottomSheet>
  );
}
