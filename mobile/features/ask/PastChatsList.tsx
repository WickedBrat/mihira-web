// Guidance › Past chats: the current chat (marked Current), then earlier ones grouped into This week
// and Earlier. Reading a chat never uses a free question.
import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight, Plus } from 'lucide-react-native';
import type { AskPastChat, AskTopic } from '@core/types/ask';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme-context';
import { chatDateLabel, groupPastChats, questionCountLabel, topicLabel, type CurrentChatSummary } from './pastChats';

interface PastChatsListProps {
  pastChats: AskPastChat[];
  current: CurrentChatSummary | null;
  onOpenCurrent: () => void;
  onOpen: (chat: AskPastChat) => void;
  onNewChat: () => void;
  now?: Date;
}

export function PastChatsList({ pastChats, current, onOpenCurrent, onOpen, onNewChat, now }: PastChatsListProps) {
  const { colors } = useTheme();
  const groups = useMemo(() => groupPastChats(pastChats, now), [pastChats, now]);

  if (!current && pastChats.length === 0) {
    return (
      <View testID="past-chats-empty" className="items-center gap-3 rounded-[24px] border border-black/[0.05] bg-[rgba(232,225,212,0.5)] px-6 py-8 dark:border-white/[0.05] dark:bg-[rgba(37,38,38,0.5)]">
        <Text className="text-center font-headline text-xl text-on-surface">No past chats yet</Text>
        <Text className="text-center font-body text-sm leading-6 text-on-surface-variant">
          Each time you start a new chat, the one before it is kept here, so you can read it again or pick it back up.
        </Text>
        <Pressable accessibilityRole="button" onPress={onNewChat} className="mt-1 min-h-[44px] flex-row items-center gap-1.5 rounded-full px-4 active:opacity-70" style={{ borderWidth: 1, borderColor: colors.secondaryFixed }}>
          <Plus size={16} color={colors.secondaryFixed} />
          <Text className="font-label text-sm" style={{ color: colors.secondaryFixed }}>Ask a question</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="gap-2.5" testID="past-chats-list">
      {current ? (
        <ChatRow
          testID="past-chat-current"
          title={current.title}
          topic={current.topic}
          meta={`${chatDateLabel(current.lastActiveAt, now)} · ${questionCountLabel(current.questionCount)}`}
          isCurrent
          onPress={onOpenCurrent}
        />
      ) : null}
      {groups.map((group) => (
        <View key={group.title} className="gap-2.5">
          <Text className="pt-2 font-label text-xs uppercase tracking-[2px] text-on-surface-variant">{group.title}</Text>
          {group.chats.map((chat) => (
            <ChatRow
              key={chat.id}
              testID={`past-chat-${chat.id}`}
              title={chat.title}
              topic={chat.topic}
              meta={`${chatDateLabel(chat.lastActiveAt, now)} · ${questionCountLabel(chat.questionCount)}`}
              onPress={() => onOpen(chat)}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function ChatRow({ title, topic, meta, isCurrent, onPress, testID }: {
  title: string;
  topic: AskTopic | null;
  meta: string;
  isCurrent?: boolean;
  onPress: () => void;
  testID: string;
}) {
  const { colors } = useTheme();
  const label = topicLabel(topic);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${isCurrent ? 'Current chat: ' : ''}${title}, ${meta}`}
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-[18px] border bg-[rgba(232,225,212,0.5)] px-4 py-3.5 active:opacity-70 dark:bg-[rgba(37,38,38,0.5)]"
      style={{ borderColor: isCurrent ? 'rgba(255,174,66,0.35)' : 'rgba(127,127,127,0.12)' }}
    >
      <View className="flex-1 gap-1">
        {label || isCurrent ? (
          <View className="flex-row items-center gap-2">
            {label ? <Text className="font-label text-[11px] uppercase tracking-[1.2px] text-secondary-dim">{label}</Text> : null}
            {isCurrent ? (
              <View className="rounded-full px-2 py-0.5" style={{ backgroundColor: colors.secondaryFixed }}>
                <Text className="font-label text-[11px]" style={{ color: colors.onPrimary }}>Current</Text>
              </View>
            ) : null}
          </View>
        ) : null}
        <Text numberOfLines={2} className="font-body-medium text-[15px] leading-[21px] text-on-surface">{title}</Text>
        <Text className="font-body text-xs text-on-surface-variant">{meta}</Text>
      </View>
      <ChevronRight size={16} color={colors.onSurfaceVariant} />
    </Pressable>
  );
}
