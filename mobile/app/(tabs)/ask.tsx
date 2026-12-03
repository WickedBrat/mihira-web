import React, { useCallback, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  View,
} from 'react-native';
import { MoreVertical } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { PageHero } from '@/components/ui/PageHero';
import { ClearChatSheet } from '@/features/ask/ClearChatSheet';
import { EmptyAskState } from '@/features/ask/EmptyAskState';
import { NaradIntro } from '@/features/ask/NaradIntro';
import { ScriptureAnswerCard } from '@/features/ask/ScriptureAnswerCard';
import { useAskState } from '@/features/ask/useAskState';
import { ChatInput } from '@/features/chat/ChatInput';
import { ChatBubble } from '@/features/chat/ChatBubble';
import { PaywallSheet } from '@/features/billing/PaywallSheet';
import { analytics } from '@/lib/analytics';
import { useSubscription } from '@/lib/subscription';
import { layout } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';
import { useUsage } from '@/lib/usage';
import { scaleFont } from '@/lib/typography';

function TypingIndicator() {
  return (
    <View className="mt-2 self-start">
      <View className="flex-row items-center gap-1 rounded-full border border-black/[0.08] bg-[rgba(232,225,212,0.7)] px-3.5 py-2 dark:border-outline-variant/10 dark:bg-[rgba(37,38,38,0.7)]">
        <View className="h-[5px] w-[5px] rounded-full bg-secondary-dim opacity-60" />
        <View className="h-[5px] w-[5px] rounded-full bg-secondary-dim opacity-40" />
        <View className="h-[5px] w-[5px] rounded-full bg-secondary-dim opacity-20" />
        <Text className="ml-1 font-body text-[12px] italic text-on-surface-variant">
          Tracing the texts…
        </Text>
      </View>
    </View>
  );
}

export default function AskScreen() {
  const { isPlus, isLoaded: isSubscriptionLoaded, openCheckout, refreshSubscription } = useSubscription();
  const { isAtLimit, isLoaded: isUsageLoaded, refresh: refreshUsage } = useUsage('ask');
  const [paywallMode, setPaywallMode] = React.useState<'blocked' | null>(null);
  const [isClearSheetOpen, setIsClearSheetOpen] = React.useState(false);
  const [shouldClearHistory, setShouldClearHistory] = React.useState(true);
  const {
    messages,
    hasMoreMessages,
    loadMoreMessages,
    isTyping,
    inputText,
    setInputText,
    sendMessage,
    clearChat,
    askContext,
    isContextLoaded,
    savedPassages,
    toggleSavedPassage,
    setFollowUpPrompt,
  } = useAskState({
    // The server counts free asks; when it says the limit is reached, show the paywall.
    onUsageLimit: () => {
      analytics.paywallShown({ feature: 'ask', mode: 'blocked' });
      setPaywallMode('blocked');
      void refreshUsage();
    },
  });
  const [hasEnteredChat, setHasEnteredChat] = React.useState(false);
  const showIntro = isContextLoaded && askContext.interactionCount === 0 && !hasEnteredChat;
  const flatListRef = useRef<FlatList>(null);
  const isLoadingMoreRef = useRef(false);
  const { colors } = useTheme();
  const savedSourceIds = useMemo(() => new Set(savedPassages.map((entry) => entry.source.id)), [savedPassages]);
  const hasMessages = messages.length > 0;
  // Gurukul hands off a question with ?prompt=…: pre-fill the input (not sent) and skip the intro.
  const { prompt: handoffPrompt } = useLocalSearchParams<{ prompt?: string }>();

  React.useEffect(() => {
    if (!handoffPrompt || !isContextLoaded) return;
    setInputText(handoffPrompt);
    setHasEnteredChat(true);
    router.setParams({ prompt: undefined });
  }, [handoffPrompt, isContextLoaded, setInputText]);

  useFocusEffect(
    useCallback(() => {
      void refreshSubscription();
    }, [refreshSubscription])
  );

  const handleScroll = useCallback(
    ({ nativeEvent }: { nativeEvent: { contentOffset: { y: number } } }) => {
      if (nativeEvent.contentOffset.y < 80 && hasMoreMessages && !isLoadingMoreRef.current) {
        isLoadingMoreRef.current = true;
        loadMoreMessages();
        setTimeout(() => {
          isLoadingMoreRef.current = false;
        }, 400);
      }
    },
    [hasMoreMessages, loadMoreMessages],
  );

  const openClearSheet = () => {
    setShouldClearHistory(true);
    setIsClearSheetOpen(true);
  };

  const handleConfirmClear = async () => {
    await clearChat({ clearHistory: shouldClearHistory });
    setIsClearSheetOpen(false);
  };

  const handleEnter = () => {
    setHasEnteredChat(true);
  };

  const handleSend = useCallback(async () => {
    const trimmed = inputText.trim();
    if (!trimmed || !isSubscriptionLoaded || !isUsageLoaded) return;

    if (!isPlus && isAtLimit) {
      analytics.paywallShown({ feature: 'ask', mode: 'blocked' });
      setPaywallMode('blocked');
      return;
    }

    // The server counts the ask (only if it is answered); re-read the count afterwards.
    await sendMessage(trimmed);
    void refreshUsage();
  }, [inputText, isAtLimit, isPlus, isSubscriptionLoaded, isUsageLoaded, refreshUsage, sendMessage]);

  if (!isContextLoaded) return <View className="flex-1" />;

  if (showIntro) {
    return (
      <>
        <NaradIntro onEnter={handleEnter} />
      </>
    );
  }

  return (
    <View className="flex-1">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: 28,
            paddingHorizontal: layout.screenPaddingX,
            paddingBottom: 28,
            gap: 28,
          }}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          onScroll={handleScroll}
          scrollEventThrottle={200}
          renderItem={({ item }) => {
            if (item.kind === 'user_message') {
              return (
                <ChatBubble
                  message={{
                    id: item.id,
                    role: item.role,
                    text: item.text,
                    timestamp: item.timestamp,
                  }}
                  senderName="Mihira"
                />
              );
            }

            return (
              <ScriptureAnswerCard
                response={item.response}
                savedSourceIds={savedSourceIds}
                onToggleSavedPassage={toggleSavedPassage}
                onUseFollowUpPrompt={setFollowUpPrompt}
              />
            );
          }}
          ListEmptyComponent={!isTyping ? <EmptyAskState onSelectPrompt={setInputText} /> : undefined}
          ListHeaderComponent={(
            <SafeAreaView edges={['top']} className="relative mb-5">
              {hasMoreMessages ? (
                <ActivityIndicator
                  size="small"
                  color={colors.onSurfaceVariant}
                  style={{ marginBottom: 12 }}
                />
              ) : null}

              {hasMessages ? (
                <>
                  <View className="mb-4 flex-row items-start justify-between gap-4">
                    <View className="flex-1">
                      <Text className="font-label text-[12px] uppercase tracking-[1.5px] text-secondary-dim">
                        Grounded in Scripture
                      </Text>
                      <Text className="mt-1 font-headline text-4xl leading-9 text-on-surface">
                        Guidance
                      </Text>
                      <Text className="mt-1 font-body leading-5 text-on-surface-variant">
                        Guidance, citations, interpretation, and practice in one clear flow.
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={openClearSheet}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      className="rounded-full border border-black/[0.06] bg-black/[0.03] p-3 dark:border-white/[0.06] dark:bg-white/[0.03]"
                    >
                      <MoreVertical color={colors.onSurfaceVariant} size={20} />
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <View className="gap-5">
                  <PageHero
                    meta="Grounded in Scripture"
                    title="Guidance"
                    subtitle="Bring a real-life question. Receive guidance rooted in sacred texts and made usable today."
                    style={{ paddingBottom: 8 }}
                    titleStyle={{ fontSize: scaleFont(38), lineHeight: scaleFont(44) }}
                    subtitleStyle={{ maxWidth: 340 }}
                  />

                  <View className="flex-row flex-wrap items-center justify-center gap-2 px-1">
                    <TrustChip label="Cited passages" />
                    <TrustChip label="Practical next step" />
                    <TrustChip label="Mordern Interpretation" />
                  </View>
                </View>
              )}
            </SafeAreaView>
          )}
          ListFooterComponent={isTyping ? <TypingIndicator /> : undefined}
        />

        <ChatInput
          value={inputText}
          onChangeText={setInputText}
          onSend={() => {
            void handleSend();
          }}
          placeholder="Ask about duty, grief, relationships, fear, work, or purpose…"
        />
      </KeyboardAvoidingView>

      <View className="h-24" />

      <ClearChatSheet
        visible={isClearSheetOpen}
        clearHistory={shouldClearHistory}
        onClose={() => setIsClearSheetOpen(false)}
        onToggleClearHistory={() => setShouldClearHistory((value) => !value)}
        onConfirm={handleConfirmClear}
      />

      <PaywallSheet
        visible={paywallMode !== null}
        feature="ask"
        mode="blocked"
        onClose={() => {
          analytics.paywallDismissed({ feature: 'ask', mode: 'blocked' });
          setPaywallMode(null);
        }}
        onUpgrade={() => {
          analytics.paywallUpgradeTapped({ feature: 'ask' });
          setPaywallMode(null);
          openCheckout('ask');
        }}
      />
    </View>
  );
}

function TrustChip({ label }: { label: string }) {
  return (
    <View className="rounded-full border border-black/[0.06] bg-black/[0.03] px-3 py-2 dark:border-white/[0.06] dark:bg-white/[0.04]">
      <Text className="font-label text-[12px] uppercase tracking-[1px] text-secondary-dim">
        {label}
      </Text>
    </View>
  );
}
