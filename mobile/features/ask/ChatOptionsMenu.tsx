// Guidance › ⋮ : New chat, See past chats, Delete this chat. A small menu under the button.
import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { History, Plus, Trash2 } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';

interface ChatOptionsMenuProps {
  visible: boolean;
  /** Distance from the top of the screen to just below the ⋮ button. */
  top: number;
  right: number;
  onClose: () => void;
  onNewChat: () => void;
  onSeePastChats: () => void;
  onDeleteChat: () => void;
}

export function ChatOptionsMenu({ visible, top, right, onClose, onNewChat, onSeePastChats, onDeleteChat }: ChatOptionsMenuProps) {
  const { colors, isDark } = useTheme();
  const danger = isDark ? '#f2a08a' : '#a8432a';
  const pick = (action: () => void) => () => {
    onClose();
    action();
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable testID="chat-options-backdrop" accessibilityLabel="Close menu" className="flex-1" onPress={onClose}>
        <View
          accessibilityRole="menu"
          className="absolute w-[230px] rounded-[18px] border border-black/[0.08] bg-surface-container-low p-1.5 dark:border-white/[0.1]"
          style={{ top, right, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 20, shadowOffset: { width: 0, height: 12 }, elevation: 12 }}
        >
          <MenuItem testID="chat-options-new" label="New chat" icon={<Plus size={18} color={colors.secondaryFixed} />} onPress={pick(onNewChat)} />
          <MenuItem testID="chat-options-past" label="See past chats" icon={<History size={18} color={colors.onSurfaceVariant} />} onPress={pick(onSeePastChats)} />
          <MenuItem testID="chat-options-delete" label="Delete this chat" color={danger} icon={<Trash2 size={18} color={danger} />} onPress={pick(onDeleteChat)} />
        </View>
      </Pressable>
    </Modal>
  );
}

function MenuItem({ label, icon, onPress, color, testID }: { label: string; icon: React.ReactNode; onPress: () => void; color?: string; testID: string }) {
  const { colors } = useTheme();
  return (
    <Pressable testID={testID} accessibilityRole="menuitem" onPress={onPress} className="min-h-[46px] flex-row items-center gap-2.5 rounded-xl px-3 active:bg-black/[0.05] dark:active:bg-white/[0.06]">
      {icon}
      <Text className="font-body text-[15px]" style={{ color: color ?? colors.onSurface }}>{label}</Text>
    </Pressable>
  );
}
