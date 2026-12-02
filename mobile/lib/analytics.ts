import { posthog } from './posthog';

export const analytics = {
  // Onboarding
  onboardingStarted: () =>
    posthog.capture('onboarding_started'),

  onboardingCompleted: (props: { has_birth_place: boolean; commitment_tier: string | null; is_signed_in: boolean }) =>
    posthog.capture('onboarding_completed', props),

  // Auth / Identity
  userSignedIn: (props: { method: 'google' | 'apple' }) =>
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

  // Chat
  chatMessageSent: (props: { guide: string | null; message_length: number; conversation_length: number }) =>
    posthog.capture('chat_message_sent', props),

  askModeSelected: (props: { mode: 'quick' | 'deep' | 'compare' }) =>
    posthog.capture('ask_mode_selected', props),

  askSubmitted: (props: { mode: 'quick' | 'deep' | 'compare'; message_length: number; conversation_length: number }) =>
    posthog.capture('ask_submitted', props),

  askSourceExpanded: (props: { source_id: string; scripture: string }) =>
    posthog.capture('ask_source_expanded', props),

  askPassageSaved: (props: { source_id: string; scripture: string; saved: boolean }) =>
    posthog.capture('ask_passage_saved', props),

  askFollowUpPromptTapped: (props: { prompt_length: number }) =>
    posthog.capture('ask_follow_up_prompt_tapped', props),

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

  paywallProceedTapped: (props: { feature: 'ask' | 'muhurat' }) =>
    posthog.capture('paywall_proceed_tapped', props),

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

  gurukulLessonLocked: (props: { lesson_id: string; course_id: string; reason: 'vow' | 'signin' | 'order' }) =>
    posthog.capture('gurukul_lesson_locked', props),

  gurukulReaderChapterOpened: (props: { chapter: number; from_cache: boolean }) =>
    posthog.capture('gurukul_reader_chapter_opened', props),

  gurukulAskHandoff: (props: { source: 'lesson' | 'reader'; lesson_id?: string; verse_id?: string }) =>
    posthog.capture('gurukul_ask_handoff', props),

  // Revenue
  subscriptionUpgraded: (props: { plan: string; simulated?: boolean }) =>
    posthog.capture('subscription_upgraded', props),
};
