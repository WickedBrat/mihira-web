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
import { ErrorState } from '@/components/ui/ErrorState';
import { OfflineNotice } from '@/components/ui/OfflineNotice';
import { useIsOffline } from '@/lib/connectivity';
import { resolvePaywallUsage } from '@/features/billing/paywallUsage';
import type { UsageLimitInfo } from '@/lib/usageClient';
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
  const {
    isAtLimit,
    isLoaded: isUsageLoaded,
    refresh: refreshUsage,
    count: usageCount,
    limit: usageLimit,
    remaining: usageRemaining,
    resetsAt: usageResetsAt,
  } = useUsage('ask');
  const [paywallMode, setPaywallMode] = React.useState<'blocked' | null>(null);
  // Sending needs the network; past chats and saved passages stay readable.
  const isOffline = useIsOffline();
  // The 429's own numbers, when the server refused the question; preferred over useUsage().
  const [limitInfo, setLimitInfo] = React.useState<UsageLimitInfo | null>(null);
  const paywallUsage = useMemo(
    () =>
      resolvePaywallUsage('ask', limitInfo, {
        count: usageCount,
        limit: usageLimit,
        remaining: usageRemaining,
        resetsAt: usageResetsAt,
      }),
    [limitInfo, usageCount, usageLimit, usageRemaining, usageResetsAt],
  );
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
    sendError,
    dismissSendError,
  } = useAskState({
    // The server counts free asks; when it says the limit is reached, show the paywall.
    onUsageLimit: (info) => {
      analytics.paywallShown({ feature: 'ask', mode: 'blocked' });
      setLimitInfo(info);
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

  // text: resend a question that failed (Retry); otherwise send what is in the input.
  const handleSend = useCallback(async (text?: string) => {
    const trimmed = (text ?? inputText).trim();
    if (!trimmed || !isSubscriptionLoaded || !isUsageLoaded) return;
    // Offline: the question stays in the box; the notice above the input says why.
    if (isOffline) return;

    if (!isPlus && isAtLimit) {
      analytics.paywallShown({ feature: 'ask', mode: 'blocked' });
      // Known from GET /api/usage, not a 429: show useUsage()'s numbers.
      setLimitInfo(null);
      setPaywallMode('blocked');
      return;
    }

    // The server counts the ask (only if it is answered); re-read the count afterwards.
    await sendMessage(trimmed);
    void refreshUsage();
  }, [inputText, isAtLimit, isOffline, isPlus, isSubscriptionLoaded, isUsageLoaded, refreshUsage, sendMessage]);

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
          ListFooterComponent={
            isTyping ? (
              <TypingIndicator />
            ) : sendError ? (
              <View className="rounded-[20px] border border-black/[0.06] bg-surface-container-low px-5 dark:border-white/[0.06]">
                <ErrorState
                  testID="ask-send-error"
                  kind={sendError.kind}
                  title={sendError.kind === 'offline' ? undefined : 'Your question didn’t reach Mihira'}
                  message={
                    sendError.kind === 'offline'
                      ? 'Your question is saved in the box below. Send it again once you’re connected.'
                      : 'Nothing was lost: your question is back in the box below.'
                  }
                  retryLabel="Send again"
                  onRetry={() => {
                    void handleSend(sendError.prompt);
                  }}
                  secondaryAction={{ label: 'Dismiss', onPress: dismissSendError }}
                />
              </View>
            ) : undefined
          }
        />

        {isOffline ? (
          <OfflineNotice
            testID="ask-offline-notice"
            className="pb-2 pt-1"
            style={{ paddingHorizontal: layout.screenPaddingX }}
            message="You’re offline. Your question will stay here until you’re connected."
          />
        ) : null}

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
        usage={paywallUsage}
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
