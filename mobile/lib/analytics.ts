import { posthog } from './posthog';

export type CheckoutSource = 'ask' | 'muhurat' | 'profile' | 'unknown';

export const analytics = {
  // Onboarding
  onboardingStarted: () =>
    posthog.capture('onboarding_started'),

  /** One per onboarding screen shown, so drop-off can be read step by step as a funnel. */
  onboardingStepViewed: (props: { step_path: string; step_index: number; total_steps: number }) =>
    posthog.capture('onboarding_step_viewed', props),

  onboardingCompleted: (props: {
    has_birth_place: boolean;
    has_birth_time: boolean;
    has_gender: boolean;
    ache_id: string | null;
    vow: string;
    is_signed_in: boolean;
  }) =>
    posthog.capture('onboarding_completed', props),

  // Auth / Identity
  userSignedIn: (props: { method: 'google' | 'apple' | 'email' }) =>
    posthog.capture('user_signed_in', props),

  userSignedOut: () =>
    posthog.capture('user_signed_out'),

  userIdentified: (userId: string, traits?: { email?: string; name?: string | null }) =>
    posthog.identify(userId, traits ?? {}),

  // Guide
  guideSelected: (props: { guide_name: string; guide_index: number }) =>
    posthog.capture('guide_selected', props),

  guideReset: () =>
    posthog.capture('guide_reset'),

  // Ask
  askSubmitted: (props: { mode: 'quick' | 'deep' | 'compare'; message_length: number; conversation_length: number }) =>
    posthog.capture('ask_submitted', props),

  // The question failed (not a 429). Never send the question text.
  askFailed: (props: { error_kind: string }) =>
    posthog.capture('ask_failed', props),

  askSourceExpanded: (props: { source_id: string; scripture: string }) =>
    posthog.capture('ask_source_expanded', props),

  askPassageSaved: (props: { source_id: string; scripture: string; saved: boolean }) =>
    posthog.capture('ask_passage_saved', props),

  askFollowUpPromptTapped: (props: { prompt_length: number }) =>
    posthog.capture('ask_follow_up_prompt_tapped', props),

  // Guidance › Past chats. Never send question text.
  askNewChat: (props: { had_messages: boolean }) =>
    posthog.capture('ask_new_chat', props),

  askPastChatOpened: (props: { question_count: number }) =>
    posthog.capture('ask_past_chat_opened', props),

  askPastChatContinued: (props: { message_count: number }) =>
    posthog.capture('ask_past_chat_continued', props),

  askPastChatDeleted: (props: { question_count: number }) =>
    posthog.capture('ask_past_chat_deleted', props),

  // Sacred Timing: the city timings are worked out for
  timingPlaceChanged: (props: { place: string; time_zone: string | null; source: 'search' | 'recent' | 'popular' | 'auto'; segment: string }) =>
    posthog.capture('timing_place_changed', props),

  // Muhurat
  muhuratQueried: (props: { event_description_length: number; date_range_days: number }) =>
    posthog.capture('muhurat_queried', props),

  // Paywall
  paywallShown: (props: { feature: 'ask' | 'muhurat'; mode: 'warning' | 'blocked' }) =>
    posthog.capture('paywall_shown', props),

  paywallDismissed: (props: { feature: 'ask' | 'muhurat'; mode: 'warning' | 'blocked' }) =>
    posthog.capture('paywall_dismissed', props),

  paywallUpgradeTapped: (props: { feature: 'ask' | 'muhurat' }) =>
    posthog.capture('paywall_upgrade_tapped', props),


  // Gurukul. Never send reflection text.
  gurukulViewed: (props: { completed_count: number; streak: number; badge_count: number }) =>
    posthog.capture('gurukul_viewed', props),

  gurukulCourseOpened: (props: { course_id: string; source: 'continue' | 'for_you' | 'courses' }) =>
    posthog.capture('gurukul_course_opened', props),

  gurukulLessonStarted: (props: { lesson_id: string; course_id: string; resumed: boolean }) =>
    posthog.capture('gurukul_lesson_started', props),

  gurukulStepViewed: (props: { lesson_id: string; step_index: number; step_type: string }) =>
    posthog.capture('gurukul_step_viewed', props),

  gurukulLessonCompleted: (props: { lesson_id: string; course_id: string; streak: number; completed_count: number; signed_in: boolean }) =>
    posthog.capture('gurukul_lesson_completed', props),

  gurukulPracticeChosen: (props: { lesson_id: string; committed: boolean }) =>
    posthog.capture('gurukul_practice_chosen', props),

  gurukulCheckInAnswered: (props: { practice_lesson_id: string; opened_lesson_id: string; outcome: 'did' | 'partly' | 'not_yet' }) =>
    posthog.capture('gurukul_check_in_answered', props),

  gurukulLessonLocked: (props: { lesson_id: string; course_id: string; reason: 'vow' | 'signin' | 'order' }) =>
    posthog.capture('gurukul_lesson_locked', props),

  gurukulReaderChapterOpened: (props: { chapter: number; from_cache: boolean }) =>
    posthog.capture('gurukul_reader_chapter_opened', props),

  gurukulAskHandoff: (props: { source: 'lesson' | 'reader'; lesson_id?: string; verse_id?: string }) =>
    posthog.capture('gurukul_ask_handoff', props),

  // Daily
  dailyAlignmentViewed: (props: { focus_area_count: number; sacred_day_count: number; alignment_streak: number }) =>
    posthog.capture('daily_alignment_viewed', props),

  dailyAlignmentFailed: (props: { error_kind: string; showing_earlier: boolean }) =>
    posthog.capture('daily_alignment_failed', props),

  // Never send the quote or reflection text.
  dailyArthReflectionOpened: (props: { quote_id: number; already_done_today: boolean }) =>
    posthog.capture('daily_arth_reflection_opened', props),

  dailyArthReflectionDone: (props: { quote_id: number }) =>
    posthog.capture('daily_arth_reflection_done', props),

  sacredDayViewed: (props: { sacred_day_id: string }) =>
    posthog.capture('sacred_day_viewed', props),

  // Notifications
  notificationOpened: (props: { notification_type: string | null; route: string }) =>
    posthog.capture('notification_opened', props),

  // App updates (store version prompt, lib/appUpdate.ts)
  updatePromptShown: (props: { kind: 'optional' | 'required'; installed_version: string | null; latest_version: string | null }) =>
    posthog.capture('update_prompt_shown', props),

  updateTapped: (props: { kind: string; where: 'banner' | 'required'; latest_version: string | null }) =>
    posthog.capture('update_tapped', props),

  updatePromptDismissed: (props: { latest_version: string }) =>
    posthog.capture('update_prompt_dismissed', props),

  // Revenue. The RevenueCat paywall is the checkout; these bracket it so paywall-to-purchase
  // conversion can be read per entry point.
  checkoutOpened: (props: { source: CheckoutSource }) =>
    posthog.capture('checkout_opened', props),

  /** result is RevenueCat's paywall result: PURCHASED, RESTORED, CANCELLED, NOT_PRESENTED or ERROR. */
  checkoutClosed: (props: { source: CheckoutSource; result: string }) =>
    posthog.capture('checkout_closed', props),

  checkoutFailed: (props: { source: CheckoutSource }) =>
    posthog.capture('checkout_failed', props),

  subscriptionUpgraded: (props: { plan: string; source?: CheckoutSource; restored?: boolean; simulated?: boolean }) =>
    posthog.capture('subscription_upgraded', props),

  // Purchase lifecycle, from the RevenueCat paywall callbacks (lib/purchaseEvents.ts).
  // source_screen is the CheckoutSource that opened the paywall.
  purchaseStarted: (props: { product_id: string; plan: string; source_screen: CheckoutSource }) =>
    posthog.capture('purchase_started', props),

  /** is_trial: the entitlement's period type is a free trial or intro offer. */
  purchaseCompleted: (props: {
    product_id: string;
    plan: string;
    price: number | null;
    currency: string | null;
    is_trial: boolean;
    source_screen: CheckoutSource;
  }) =>
    posthog.capture('purchase_completed', props),

  purchaseFailed: (props: { product_id: string; error_code: string; user_cancelled: boolean }) =>
    posthog.capture('purchase_failed', props),

  purchaseRestored: (props: { plan: 'free' | 'plus' }) =>
    posthog.capture('purchase_restored', props),

  subscriptionManageOpened: () =>
    posthog.capture('subscription_manage_opened'),

  /** Kept on the person so every insight can be split by free vs Plus. */
  setPlan: (plan: 'free' | 'plus') =>
    posthog.setPersonProperties({ plan }, undefined, false),
};
