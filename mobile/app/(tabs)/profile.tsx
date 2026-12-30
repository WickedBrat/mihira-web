import React, { useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { useAuth, useUser } from '@/lib/auth';
import { SacredButton } from '@/components/ui/SacredButton';
import { OfflineNotice } from '@/components/ui/OfflineNotice';
import { useIsOffline } from '@/lib/connectivity';
import { PageFooter } from '@/components/ui/PageFooter';
import { useGuide } from '@/lib/guideStore';
import { ProfileAuthSheet } from '@/features/profile/components/ProfileAuthSheet';
import { ProfileFields } from '@/features/profile/components/ProfileFields';
import { ProfileTextSheet } from '@/features/profile/components/ProfileTextSheet';
import { ProfileDateTimeSheet } from '@/features/profile/components/ProfileDateTimeSheet';
import { DEFAULT_BIRTH_DATE, PROFILE_FIELDS, type ProfileFieldId } from '@/features/profile/constants';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { DailyReminderCard, DailyReminderTimeSheet } from '@/features/profile/components/DailyReminderCard';
import { useDailyReminder } from '@/features/profile/useDailyReminder';
import { useVow } from '@/features/vow/useVow';
import { StreaksCard } from '@/features/streaks/StreaksCard';
import { GurukulBadgesCard } from '@/features/gurukul/GurukulBadgesCard';
import { ProfileHeader } from '@/features/profile/components/ProfileHeader';
import { ProfileHero } from '@/features/profile/components/ProfileHero';
import { ProfileSettingsSheet } from '@/features/profile/components/ProfileSettingsSheet';
import { PremiumCard } from '@/features/profile/components/PremiumCard';
import { useProfile } from '@/features/profile/useProfile';
import { useToast } from '@/components/ui/ToastProvider';
import {
  formatBirthDateTime,
  getProfileDisplayName,
  getProfileInitials,
  getZodiacSign,
  mergeDateAndTime,
  parseBirthDateTime,
} from '@/features/profile/utils';
import { useSignIn } from '@/features/auth/useSignIn';
import { useSubscription } from '@/lib/subscription';
import { PlansScreen } from '@/features/billing/PlansScreen';
import { layout } from '@/lib/theme';
import { useTabBarInset } from '@/lib/tabBarInset';
import { clearDeviceStateAfterSignOut } from '@/lib/signOutCleanup';
import { clearCachedDailyAlignment } from '@/lib/dailyAlignmentStorage';
import { router } from 'expo-router';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { analytics } from '@/lib/analytics';
import { posthog } from '@/lib/posthog';
import { deriveMoonProfileFromBirthDt } from '@core/vedic/moonProfile';
import { useBirthCoords } from '@/features/profile/useBirthCoords';
import { clearAskState } from '@/lib/askStorage';
import { clearNaradState } from '@/lib/naradStorage';
import { clearOnboardingCompleted } from '@/lib/onboardingStatus';
import { resetOnboardingNewData } from '@/lib/onboardingNewStore';

const ENABLE_DEV_BUTTONS = Constants.expoConfig?.extra?.enableDevButtons === true;

export default function ProfileScreen() {
  const { isSignedIn, userId, signOut } = useAuth();
  const tabBarInset = useTabBarInset();
  const { user } = useUser();
  const { showToast } = useToast();
  const { profile, updateField, saveField } = useProfile();
  const signedIn = Boolean(isSignedIn);
  // Profile edits save to the account, so they wait for a connection.
  const isOffline = useIsOffline();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthSheetOpen, setIsAuthSheetOpen] = useState(false);
  const authSheetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { clearGuide } = useGuide();
  const { isPlus, openCheckout, openCustomerCenter, refreshSubscription } = useSubscription();
  const [isPlansOpen, setIsPlansOpen] = useState(false);
  const dailyReminder = useDailyReminder(signedIn ? userId : null);
  const vow = useVow();
  const [isReminderTimeSheetOpen, setIsReminderTimeSheetOpen] = useState(false);
  const [editingTextField, setEditingTextField] = useState<'name' | 'birth_place' | null>(null);
  const [isBirthSheetOpen, setIsBirthSheetOpen] = useState(false);
  const [birthDraft, setBirthDraft] = useState<Date>(DEFAULT_BIRTH_DATE);
  const editingTextConfig = PROFILE_FIELDS.find((field) => field.id === editingTextField) ?? null;

  const saveBirthDateTime = (value: Date) => {
    void saveField('birth_dt', formatBirthDateTime(value));
  };

  const openFieldEditor = (id: ProfileFieldId) => {
    if (id !== 'birth_dt') {
      setEditingTextField(id);
      return;
    }
    const current = parseBirthDateTime(profile.birth_dt) ?? DEFAULT_BIRTH_DATE;
    if (Platform.OS === 'android') {
      // Android: the system date dialog, then the time dialog; saved once both are set.
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        minimumDate: new Date(1900, 0, 1),
        maximumDate: new Date(),
        onChange: (dateEvent, pickedDate) => {
          if (dateEvent.type !== 'set' || !pickedDate) return;
          DateTimePickerAndroid.open({
            value: current,
            mode: 'time',
            onChange: (timeEvent, pickedTime) => {
              if (timeEvent.type !== 'set' || !pickedTime) return;
              saveBirthDateTime(mergeDateAndTime(pickedDate, pickedTime));
            },
          });
        },
      });
      return;
    }
    setBirthDraft(current);
    setIsBirthSheetOpen(true);
  };

  useFocusEffect(
    React.useCallback(() => {
      void refreshSubscription();
    }, [refreshSubscription])
  );

  // Other screens link here with ?edit=birth_dt|birth_place (e.g. Daily's "Add birth details").
  const { edit: editParam } = useLocalSearchParams<{ edit?: string }>();
  React.useEffect(() => {
    if (editParam !== 'birth_dt' && editParam !== 'birth_place') return;
    router.setParams({ edit: undefined });
    if (isOffline) return; // The fields show "Connect to edit" instead.
    if (signedIn) openFieldEditor(editParam);
    else openAuthSheet();
    // openFieldEditor/openAuthSheet are recreated each render; run once per link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editParam]);

  const { signInWithGoogle, signInWithApple, isLoading: isSigningIn, loadingProvider, isOffline: isSignInOffline } = useSignIn(() => {
    setIsAuthSheetOpen(false);
  });

  const closeSettingsSheet = () => setIsSettingsOpen(false);

  const openSettingsSheet = () => setIsSettingsOpen(true);

  const openAuthSheet = () => {
    closeSettingsSheet();
    if (authSheetTimeoutRef.current) clearTimeout(authSheetTimeoutRef.current);
    authSheetTimeoutRef.current = setTimeout(() => setIsAuthSheetOpen(true), 240);
  };

  const displayName = getProfileDisplayName(profile.name, user?.firstName, user?.lastName);
  const initials = getProfileInitials(profile.name, user?.firstName, user?.lastName);
  const zodiacSign = getZodiacSign(profile.birth_dt);
  const birthCoords = useBirthCoords(profile.birth_place);
  const moonProfile = deriveMoonProfileFromBirthDt(profile.birth_dt, birthCoords);
  const userIdLabel = signedIn ? (userId?.slice(0, 8) ?? '—') : '—';
  const identityEmail = user?.primaryEmailAddress?.emailAddress ?? '';

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: layout.screenPaddingX,
          paddingTop: 10,
          paddingBottom: 220 + tabBarInset,
          gap: 14,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ProfileHeader onOpenSettings={openSettingsSheet} />

        <ProfileHero
          displayName={displayName}
          initials={initials}
          avatarUrl={user?.imageUrl ?? null}
          isSignedIn={signedIn}
          zodiacSign={zodiacSign}
          planLabel={isPlus ? 'Mihira Plus' : 'Free Plan'}
        />

        <PremiumCard
          isPlus={isPlus}
          onPress={() => setIsPlansOpen(true)}
        />

        {signedIn && isOffline ? (
          <OfflineNotice className="px-1" message="You’re offline. Connect to the internet to edit your details." />
        ) : null}

        <ProfileFields
          profile={profile}
          moonProfile={moonProfile}
          onEditField={signedIn && !isOffline ? openFieldEditor : undefined}
        />

        {vow.status ? (
          <StreaksCard streaks={vow.status.streaks} unlocked={vow.status.everKept} />
        ) : null}

        <GurukulBadgesCard vowKept={Boolean(vow.status?.everKept)} />

        {Platform.OS !== 'web' && dailyReminder.setting ? (
          <DailyReminderCard
            setting={dailyReminder.setting}
            onChangeEnabled={(enabled) => void dailyReminder.setEnabled(enabled)}
            onChangeMinutes={(minutes) => void dailyReminder.setMinutes(minutes)}
            onOpenIosTimeSheet={() => setIsReminderTimeSheetOpen(true)}
            sacredDaysEnabled={dailyReminder.sacredDaysEnabled}
            onChangeSacredDaysEnabled={(enabled) => void dailyReminder.setSacredDaysEnabled(enabled)}
          />
        ) : null}

        {ENABLE_DEV_BUTTONS && (
          <View className="gap-3">
            <SacredButton
              label="Reset Ask Tab State"
              onPress={async () => {
                await clearGuide();
                await clearNaradState();
                await clearAskState();
                analytics.guideReset();
                showToast({ type: 'success', title: 'Guide Reset', message: 'The ask tab state has been cleared.' });
              }}
              variant="secondary"
              fullWidth
            />
            <SacredButton
              label="Trigger Onboarding Flow"
              onPress={async () => {
                await clearOnboardingCompleted({ userId: signedIn ? userId : null });
                await resetOnboardingNewData();
                router.push('/onboarding-new');
              }}
              variant="secondary"
              fullWidth
            />
            <SacredButton
              label="Clear Daily Suggestion"
              onPress={async () => {
                await clearCachedDailyAlignment();
                showToast({ type: 'success', title: 'Cache Cleared', message: 'Daily suggestion will refresh on next load.' });
              }}
              variant="secondary"
              fullWidth
            />
          </View>
        )}

        <PageFooter />
      </ScrollView>

      <ProfileSettingsSheet
        visible={isSettingsOpen}
        onClose={closeSettingsSheet}
        isSignedIn={signedIn}
        initials={initials}
        fullName={displayName}
        email={identityEmail}
        language={profile.language}
        region={profile.region}
        userIdLabel={userIdLabel}
        onSelectLanguage={(language) => updateField('language', language)}
        isPlus={isPlus}
        onOpenPlans={() => {
          closeSettingsSheet();
          setTimeout(() => setIsPlansOpen(true), 240);
        }}
        onManageAccount={() => {
          closeSettingsSheet();
          router.push('/user-profile');
        }}
        onOpenAuth={openAuthSheet}
        onSignOut={async () => {
          try {
            analytics.userSignedOut();
            posthog.reset();
            const signedOutUserId = userId;
            await signOut();
            await clearDeviceStateAfterSignOut(signedOutUserId);
            closeSettingsSheet();
            showToast({
              type: 'success',
              title: 'Signed out',
              message: 'Your account session has been cleared.',
            });
            // Whoever uses the app next starts from the beginning of onboarding.
            router.replace('/onboarding-new');
          } catch (error) {
            console.error('[profile] sign out error', error);
            showToast({
              type: 'error',
              title: 'Could not sign out',
              message: 'Please try again.',
            });
          }
        }}
      />

      {Platform.OS === 'ios' && dailyReminder.setting ? (
        <DailyReminderTimeSheet
          visible={isReminderTimeSheetOpen}
          minutes={dailyReminder.setting.minutes}
          onClose={() => setIsReminderTimeSheetOpen(false)}
          onConfirm={(minutes) => {
            setIsReminderTimeSheetOpen(false);
            void dailyReminder.setMinutes(minutes);
          }}
        />
      ) : null}

      <ProfileTextSheet
        visible={editingTextField !== null}
        title={editingTextConfig?.label ?? ''}
        placeholder={editingTextConfig?.placeholder ?? ''}
        autoCapitalize={editingTextConfig?.autoCapitalize ?? 'words'}
        initialValue={editingTextField ? profile[editingTextField] : ''}
        suggestPlaces={editingTextField === 'birth_place'}
        onClose={() => setEditingTextField(null)}
        onSave={(value) => {
          const field = editingTextField;
          setEditingTextField(null);
          if (field) void saveField(field, value);
        }}
      />

      {Platform.OS !== 'android' ? (
        <ProfileDateTimeSheet
          visible={isBirthSheetOpen}
          value={birthDraft}
          onChangeDate={(date) => setBirthDraft((current) => mergeDateAndTime(date, current))}
          onChangeTime={(time) => setBirthDraft((current) => mergeDateAndTime(current, time))}
          onClose={() => setIsBirthSheetOpen(false)}
          onConfirm={() => {
            setIsBirthSheetOpen(false);
            saveBirthDateTime(birthDraft);
          }}
        />
      ) : null}

      <ProfileAuthSheet
        visible={isAuthSheetOpen}
        onClose={() => setIsAuthSheetOpen(false)}
        onSignInWithGoogle={signInWithGoogle}
        onSignInWithApple={signInWithApple}
        isLoading={isSigningIn}
        loadingProvider={loadingProvider}
        isOffline={isSignInOffline}
        onEmailSignedIn={() => setIsAuthSheetOpen(false)}
      />

      {isPlansOpen && (
        <View className="absolute inset-0">
          <PlansScreen
            isPlus={isPlus}
            isCheckoutLoading={false}
            onUpgrade={() => {
              setIsPlansOpen(false);
              openCheckout('profile');
            }}
            onManageSubscription={() => {
              setIsPlansOpen(false);
              openCustomerCenter();
            }}
            onClose={() => setIsPlansOpen(false)}
          />
        </View>
      )}
    </SafeAreaView>
  );
}
