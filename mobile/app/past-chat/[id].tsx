// app/past-chat/[id].tsx
// Guidance › Past chats › one chat: the whole conversation, read only. "Continue this chat" makes it
// the current chat again (the current one moves to Past chats). Reading never uses a free question.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { ChevronLeft, Trash2 } from 'lucide-react-native';
import type { AskPastChat, AskSavedPassage, ScriptureSource } from '@core/types/ask';
import { Text } from '@/components/ui/Text';
import { SacredButton } from '@/components/ui/SacredButton';
import { ChatBubble } from '@/features/chat/ChatBubble';
import { ScriptureAnswerCard } from '@/features/ask/ScriptureAnswerCard';
import { DeleteChatSheet } from '@/features/ask/DeleteChatSheet';
import { chatDateLabel, questionCountLabel, shownTime, topicLabel } from '@/features/ask/pastChats';
import { deletePastChat, loadPastChats, loadSavedPassages, saveSavedPassages } from '@/lib/askStorage';
import { analytics } from '@/lib/analytics';
import { hapticLight } from '@/lib/haptics';
import { layout } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';

function goToGuidance(params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  // Cast until expo-router regenerates its typed-routes file.
  router.navigate(`/(tabs)/ask?${query}` as Href);
}

export default function PastChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark } = useTheme();
  const [chat, setChat] = useState<AskPastChat | null | undefined>(undefined);
  const [savedPassages, setSavedPassages] = useState<AskSavedPassage[]>([]);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const danger = isDark ? '#f2a08a' : '#a8432a';

  useEffect(() => {
    let live = true;
    void Promise.all([loadPastChats(), loadSavedPassages()]).then(([chats, passages]) => {
      if (!live) return;
      setChat(chats.find((c) => c.id === id) ?? null);
      setSavedPassages(passages);
    });
    return () => {
      live = false;
    };
  }, [id]);

  const savedSourceIds = useMemo(() => new Set(savedPassages.map((entry) => entry.source.id)), [savedPassages]);

  const toggleSavedPassage = useCallback((source: ScriptureSource) => {
    setSavedPassages((prev) => {
      const exists = prev.some((entry) => entry.source.id === source.id);
      const next = exists ? prev.filter((entry) => entry.source.id !== source.id) : [...prev, { source, savedAt: new Date().toISOString() }];
      void saveSavedPassages(next);
      analytics.askPassageSaved({ source_id: source.id, scripture: source.scripture, saved: !exists });
      return next;
    });
  }, []);

  const continueChat = (prompt?: string) => {
    if (!chat) return;
    hapticLight();
    goToGuidance(prompt ? { continueChat: chat.id, prompt } : { continueChat: chat.id });
  };

  const confirmDelete = async () => {
    if (!chat) return;
    setIsDeleteOpen(false);
    analytics.askPastChatDeleted({ question_count: chat.questionCount });
    await deletePastChat(chat.id);
    router.back();
  };

  const back = () => {
    hapticLight();
    if (router.canGoBack()) router.back();
    else goToGuidance({});
  };

  const topic = topicLabel(chat?.topic);

  return (
    <View className="flex-1 bg-surface" testID="past-chat-screen">
      <SafeAreaView edges={['top']} className="flex-1">
        <View className="flex-row items-center justify-between px-4 pb-1 pt-1">
          <Pressable testID="past-chat-back" accessibilityRole="button" accessibilityLabel="Back to past chats" onPress={back} hitSlop={8} className="min-h-[44px] flex-row items-center gap-1 pr-3 active:opacity-60">
            <ChevronLeft size={22} color={colors.onSurfaceVariant} />
            <Text className="font-body text-[15px] text-on-surface-variant">Past chats</Text>
          </Pressable>
          {chat ? (
            <Pressable testID="past-chat-delete" accessibilityRole="button" accessibilityLabel="Delete this chat" onPress={() => setIsDeleteOpen(true)} className="h-11 w-11 items-center justify-center rounded-full border border-black/[0.06] bg-black/[0.03] active:opacity-60 dark:border-white/[0.06] dark:bg-white/[0.03]">
              <Trash2 size={18} color={danger} />
            </Pressable>
          ) : null}
        </View>

        {chat === null ? (
          <View className="flex-1 items-center justify-center gap-2 px-8" testID="past-chat-missing">
            <Text className="text-center font-headline text-xl text-on-surface">This chat isn’t here any more</Text>
            <Text className="text-center font-body text-sm leading-6 text-on-surface-variant">It may have been deleted or continued on another phone.</Text>
          </View>
        ) : chat ? (
          <>
            <ScrollView contentContainerStyle={{ paddingHorizontal: layout.screenPaddingX, paddingTop: 8, paddingBottom: 28, gap: 24 }} showsVerticalScrollIndicator={false}>
              <View className="gap-1.5">
                <Text className="font-label text-[11px] uppercase tracking-[1.2px] text-secondary-dim">
                  {[topic, chatDateLabel(chat.lastActiveAt), questionCountLabel(chat.questionCount)].filter(Boolean).join(' · ')}
                </Text>
                <Text className="font-headline text-2xl leading-[30px] text-on-surface">{chat.title}</Text>
              </View>
              <View className="h-px bg-black/[0.06] dark:bg-white/[0.06]" />
              {chat.messages.map((item) =>
                item.kind === 'user_message' ? (
                  <ChatBubble key={item.id} message={{ id: item.id, role: item.role, text: item.text, timestamp: shownTime(item) }} senderName="Mihira" />
                ) : (
                  <ScriptureAnswerCard
                    key={item.id}
                    response={item.response}
                    savedSourceIds={savedSourceIds}
                    onToggleSavedPassage={toggleSavedPassage}
                    onUseFollowUpPrompt={(prompt) => continueChat(prompt)}
                  />
                )
              )}
            </ScrollView>
            <View className="gap-2 border-t border-black/[0.06] px-4 pb-4 pt-3 dark:border-white/[0.06]">
              <SacredButton label="Continue this chat" onPress={() => continueChat()} fullWidth />
              <Text className="text-center font-body text-xs leading-[17px] text-on-surface-variant">
                Mihira picks up where you left off. Reading past chats never uses a free question.
              </Text>
            </View>
          </>
        ) : null}
      </SafeAreaView>

      <DeleteChatSheet visible={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} onConfirm={() => { void confirmDelete(); }} />
    </View>
  );
}
