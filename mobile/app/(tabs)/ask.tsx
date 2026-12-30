import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  ScrollView,
  TouchableOpacity,
  View,
  type HostInstance,
} from 'react-native';
import { MoreVertical } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { PageHero } from '@/components/ui/PageHero';
import { ChatOptionsMenu } from '@/features/ask/ChatOptionsMenu';
import { DeleteChatSheet } from '@/features/ask/DeleteChatSheet';
import { PastChatsList } from '@/features/ask/PastChatsList';
import { shownTime } from '@/features/ask/pastChats';
import { SegmentedTabs, type SegmentedTab } from '@/components/ui/SegmentedTabs';
import { hapticLight } from '@/lib/haptics';
import { PromptCarousel } from '@/features/ask/PromptCarousel';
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
import { useTabBarInset } from '@/lib/tabBarInset';
import { scaleFont } from '@/lib/typography';

type GuidanceSegment = 'seek' | 'past';

const SEGMENTS: SegmentedTab<GuidanceSegment>[] = [
  { key: 'seek', label: 'Seek Guidance' },
  { key: 'past', label: 'Past chats' },
];

const DOT_STEP_MS = 160;
const DOT_RISE_MS = 320;
const DOT_CYCLE_MS = 1100;

// One dot of the "Tracing the texts…" wave: it lifts and brightens, then settles,
// each dot starting DOT_STEP_MS after the one before it.
function TypingDot({ index }: { index: number }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      progress.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }), -1, true);
      return () => cancelAnimation(progress);
    }
    const rest = DOT_CYCLE_MS - DOT_RISE_MS * 2;
    progress.value = withDelay(
      index * DOT_STEP_MS,
      withRepeat(
        withSequence(
          withTiming(1, { duration: DOT_RISE_MS, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: DOT_RISE_MS, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: rest }),
        ),
        -1,
      ),
    );
    return () => cancelAnimation(progress);
  }, [index, progress, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.25 + progress.value * 0.75,
    transform: reduceMotion
      ? []
      : [{ translateY: -3 * progress.value }, { scale: 1 + progress.value * 0.25 }],
  }));

  return (
    <Animated.View style={style}>
      <View className="h-[5px] w-[5px] rounded-full bg-secondary-dim" />
    </Animated.View>
  );
}

function TypingIndicator() {
  return (
    <View className="mt-2 self-start">
      <View className="flex-row items-center gap-1 rounded-full border border-black/[0.08] bg-[rgba(232,225,212,0.7)] px-3.5 py-2 dark:border-outline-variant/10 dark:bg-[rgba(37,38,38,0.7)]">
        <TypingDot index={0} />
        <TypingDot index={1} />
        <TypingDot index={2} />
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
  const [segment, setSegment] = React.useState<GuidanceSegment>('seek');
  const [menuAt, setMenuAt] = React.useState<{ top: number; right: number } | null>(null);
  const [isDeleteSheetOpen, setIsDeleteSheetOpen] = React.useState(false);
  const menuButtonRef = useRef<HostInstance>(null);
  const {
    messages,
    hasMoreMessages,
    loadMoreMessages,
    isTyping,
    inputText,
    setInputText,
    sendMessage,
    clearChat,
    isContextLoaded,
    savedPassages,
    toggleSavedPassage,
    setFollowUpPrompt,
    sendError,
    dismissSendError,
    pastChats,
    currentChat,
    refreshPastChats,
    startNewChat,
    continueChat,
  } = useAskState({
    // The server counts free asks; when it says the limit is reached, show the paywall.
    onUsageLimit: (info) => {
      analytics.paywallShown({ feature: 'ask', mode: 'blocked' });
      setLimitInfo(info);
      setPaywallMode('blocked');
      void refreshUsage();
    },
  });
  const flatListRef = useRef<FlatList>(null);
  const tabBarInset = useTabBarInset();
  const isLoadingMoreRef = useRef(false);
  const { colors } = useTheme();
  const savedSourceIds = useMemo(() => new Set(savedPassages.map((entry) => entry.source.id)), [savedPassages]);
  const hasMessages = messages.length > 0;
  // Gurukul hands off a question with ?prompt=…: pre-fill the input (not sent).
  // A past chat hands back ?continueChat=<id> (and maybe a follow-up ?prompt=…) to make it current.
  const { prompt: handoffPrompt, continueChat: continueId } = useLocalSearchParams<{ prompt?: string; continueChat?: string }>();

  React.useEffect(() => {
    if ((!handoffPrompt && !continueId) || !isContextLoaded) return;
    router.setParams({ prompt: undefined, continueChat: undefined });
    void (async () => {
      if (continueId) await continueChat(continueId);
      if (handoffPrompt) setInputText(handoffPrompt);
      setSegment('seek');
    })();
  }, [continueChat, continueId, handoffPrompt, isContextLoaded, setInputText]);

  useFocusEffect(
    useCallback(() => {
      void refreshSubscription();
      void refreshPastChats();
    }, [refreshPastChats, refreshSubscription])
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

  const openMenu = () => {
    hapticLight();
    menuButtonRef.current?.measureInWindow((x, y, width, height) => {
      setMenuAt({ top: y + height + 8, right: Math.max(12, layout.screenPaddingX) });
    });
  };

  const handleConfirmDelete = async () => {
    setIsDeleteSheetOpen(false);
    await clearChat({ clearHistory: true });
  };

  const handleNewChat = async () => {
    await startNewChat();
    setSegment('seek');
  };

  const openPastChat = (id: string) => {
    hapticLight();
    analytics.askPastChatOpened({ question_count: pastChats.find((chat) => chat.id === id)?.questionCount ?? 0 });
    // Cast until expo-router regenerates its typed-routes file (it does on the next `expo start`).
    router.push(`/past-chat/${encodeURIComponent(id)}` as Href);
  };

  const segmentSwitch = <SegmentedTabs tabs={SEGMENTS} value={segment} onChange={setSegment} testIDPrefix="guidance-segment" />;

  // The same header on Seek Guidance (before the first question) and on Past chats.
  const guidanceHeader = (
    <View className="gap-5">
      <PageHero
        meta="Grounded in Scripture"
        title="Guidance"
        subtitle="Start with what’s weighing on you. Mihira will interpret your problem, search the texts, cite the passages that speak to it, and turn them into guidance you can use today."
        style={{ paddingBottom: 8 }}
        titleStyle={{ fontSize: scaleFont(38), lineHeight: scaleFont(47) }}
        subtitleStyle={{ maxWidth: 340 }}
      />
      {segmentSwitch}
    </View>
  );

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

  if (segment === 'past') {
    return (
      <View className="flex-1">
        <ScrollView
          testID="past-chats-screen"
          contentContainerStyle={{ paddingTop: 28, paddingHorizontal: layout.screenPaddingX, paddingBottom: 140 + tabBarInset, gap: 24 }}
          showsVerticalScrollIndicator={false}
        >
          <SafeAreaView edges={['top']}>{guidanceHeader}</SafeAreaView>
          <PastChatsList
            pastChats={pastChats}
            current={currentChat}
            onOpenCurrent={() => setSegment('seek')}
            onOpen={(chat) => openPastChat(chat.id)}
            onNewChat={() => setSegment('seek')}
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <KeyboardAvoidingView
        className="flex-1"
        // 'padding' on Android too: 'height' does nothing next to the flex-1 class, whose flexBasis/flexGrow win over it.
        behavior="padding"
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
          // Only follow the conversation down; the empty state (hero + prompt cards) stays at the top.
          onContentSizeChange={() => {
            if (hasMessages) flatListRef.current?.scrollToEnd({ animated: true });
          }}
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
                    timestamp: shownTime(item),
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
          ListEmptyComponent={!isTyping ? <PromptCarousel onSelectPrompt={setInputText} bleed={layout.screenPaddingX} /> : undefined}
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
                    </View>
                    <View ref={menuButtonRef} collapsable={false}>
                      <TouchableOpacity
                        testID="chat-options-button"
                        accessibilityRole="button"
                        accessibilityLabel="Chat options"
                        onPress={openMenu}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        className="rounded-full border border-black/[0.06] bg-black/[0.03] p-3 dark:border-white/[0.06] dark:bg-white/[0.03]"
                      >
                        <MoreVertical color={colors.onSurfaceVariant} size={20} />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {segmentSwitch}
                </>
              ) : (
                guidanceHeader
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

      <View style={{ height: 96 + tabBarInset }} />

      <ChatOptionsMenu
        visible={menuAt !== null}
        top={menuAt?.top ?? 0}
        right={menuAt?.right ?? 0}
        onClose={() => setMenuAt(null)}
        onNewChat={() => { void handleNewChat(); }}
        onSeePastChats={() => setSegment('past')}
        onDeleteChat={() => setIsDeleteSheetOpen(true)}
      />

      <DeleteChatSheet
        visible={isDeleteSheetOpen}
        onClose={() => setIsDeleteSheetOpen(false)}
        onConfirm={() => { void handleConfirmDelete(); }}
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
