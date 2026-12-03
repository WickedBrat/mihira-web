import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseClient } from '@/lib/supabase';
import { getOnboardingState } from '@/lib/onboardingStatus';
import { getOnboardingNavigation } from '@/lib/onboardingRouting';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

const COMPLETED_KEY = '@mihira/onboarding-completed:v3';
const STEP_KEY = '@mihira/onboarding-step:v1';
const OWNER_KEY = '@mihira/onboarding-completed-user:v1';
const USER_ID = 'user-a-1111';
const OTHER_USER_ID = 'user-b-2222';

function mockRemoteRead(result: { data?: unknown; error?: unknown } | Error) {
  const maybeSingle =
    result instanceof Error ? jest.fn().mockRejectedValue(result) : jest.fn().mockResolvedValue(result);
  const eq = jest.fn(() => ({ maybeSingle }));
  const select = jest.fn(() => ({ eq }));
  const from = jest.fn(() => ({ select }));
  (getSupabaseClient as jest.Mock).mockReturnValue({ from });
  return { from, maybeSingle };
}

describe('onboarding completion: the phone wins', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it('a signed-in launch with the server read failing and completion on the phone goes to the tabs', async () => {
    await AsyncStorage.multiSet([
      [COMPLETED_KEY, 'true'],
      [STEP_KEY, 'completed'],
      [OWNER_KEY, USER_ID],
    ]);
    const { from } = mockRemoteRead(new Error('Network request failed'));

    const state = await getOnboardingState({ userId: USER_ID });

    expect(state).toEqual({ completed: true, step: 'completed' });
    expect(from).not.toHaveBeenCalled();
    expect(getOnboardingNavigation(state, '/onboarding-new/step-3')).toEqual({ type: 'replace', href: '/(tabs)' });
    expect(getOnboardingNavigation(state, '/')).toEqual({ type: 'none' });
  });

  it('the phone saying complete for this account wins over a server that says not complete', async () => {
    await AsyncStorage.multiSet([
      [COMPLETED_KEY, 'true'],
      [OWNER_KEY, USER_ID],
    ]);
    mockRemoteRead({ data: { onboarding_completed: false, onboarding_step: '/onboarding-new/step-4' }, error: null });

    await expect(getOnboardingState({ userId: USER_ID })).resolves.toMatchObject({ completed: true });
  });

  it('nothing on the phone and the server saying complete: goes to the tabs and saves completion locally', async () => {
    mockRemoteRead({ data: { onboarding_completed: true, onboarding_step: 'completed' }, error: null });

    const state = await getOnboardingState({ userId: USER_ID });

    expect(state).toEqual({ completed: true, step: 'completed' });
    expect(getOnboardingNavigation(state, '/onboarding-new')).toEqual({ type: 'replace', href: '/(tabs)' });
    await expect(AsyncStorage.getItem(COMPLETED_KEY)).resolves.toBe('true');
    await expect(AsyncStorage.getItem(OWNER_KEY)).resolves.toBe(USER_ID);

    // Next launch offline: the phone now answers on its own.
    mockRemoteRead(new Error('offline'));
    await expect(getOnboardingState({ userId: USER_ID })).resolves.toMatchObject({ completed: true });
  });

  it('nothing on the phone and the server not complete: resumes the server step without saving completion', async () => {
    mockRemoteRead({ data: { onboarding_completed: false, onboarding_step: '/onboarding-new/step-9' }, error: null });

    const state = await getOnboardingState({ userId: USER_ID });

    expect(state).toEqual({ completed: false, step: '/onboarding-new/step-9' });
    expect(getOnboardingNavigation(state, '/')).toEqual({ type: 'replace', href: '/onboarding-new/step-9' });
    await expect(AsyncStorage.getItem(COMPLETED_KEY)).resolves.toBeNull();
  });

  it('completion kept for another account: a server with no row sends this account into onboarding', async () => {
    await AsyncStorage.multiSet([
      [COMPLETED_KEY, 'true'],
      [STEP_KEY, 'completed'],
      [OWNER_KEY, OTHER_USER_ID],
    ]);
    mockRemoteRead({ data: null, error: null });

    const state = await getOnboardingState({ userId: USER_ID });

    expect(state).toEqual({ completed: false, step: null });
    expect(getOnboardingNavigation(state, '/')).toEqual({ type: 'replace', href: '/onboarding-new' });
    await expect(AsyncStorage.getItem(COMPLETED_KEY)).resolves.toBeNull();
    await expect(AsyncStorage.getItem(OWNER_KEY)).resolves.toBeNull();
  });

  it('completion with no recorded account (saved before owners were stored) and a server not complete: onboarding', async () => {
    // A deleted and recreated account: the old completion is still on the phone, the new row is empty.
    await AsyncStorage.multiSet([
      [COMPLETED_KEY, 'true'],
      [STEP_KEY, 'completed'],
    ]);
    mockRemoteRead({ data: { onboarding_completed: false, onboarding_step: null }, error: null });

    const state = await getOnboardingState({ userId: USER_ID });

    expect(state).toEqual({ completed: false, step: null });
    await expect(AsyncStorage.getItem(COMPLETED_KEY)).resolves.toBeNull();
  });

  it('completion with no recorded account and a server that says complete: adopts it for this account', async () => {
    await AsyncStorage.setItem(COMPLETED_KEY, 'true');
    mockRemoteRead({ data: { onboarding_completed: true, onboarding_step: 'completed' }, error: null });

    await expect(getOnboardingState({ userId: USER_ID })).resolves.toEqual({ completed: true, step: 'completed' });
    await expect(AsyncStorage.getItem(OWNER_KEY)).resolves.toBe(USER_ID);
  });

  it('completion kept for another account and the server unreachable: the phone value is used', async () => {
    await AsyncStorage.multiSet([
      [COMPLETED_KEY, 'true'],
      [OWNER_KEY, OTHER_USER_ID],
    ]);
    mockRemoteRead(new Error('offline'));

    await expect(getOnboardingState({ userId: USER_ID })).resolves.toMatchObject({ completed: true });
    await expect(AsyncStorage.getItem(COMPLETED_KEY)).resolves.toBe('true');
  });

  it('signed out: completion on the phone is used without asking the server', async () => {
    await AsyncStorage.multiSet([
      [COMPLETED_KEY, 'true'],
      [OWNER_KEY, OTHER_USER_ID],
    ]);
    const { from } = mockRemoteRead(new Error('should not be called'));

    await expect(getOnboardingState()).resolves.toMatchObject({ completed: true });
    expect(from).not.toHaveBeenCalled();
  });

  it('nothing on the phone and the server unreachable: stays in onboarding at the phone step', async () => {
    await AsyncStorage.setItem(STEP_KEY, '/onboarding-new/step-12');
    mockRemoteRead(new Error('offline'));

    const state = await getOnboardingState({ userId: USER_ID });

    expect(state).toEqual({ completed: false, step: '/onboarding-new/step-12' });
  });
});

describe('getOnboardingNavigation', () => {
  it('records the current step while onboarding', () => {
    expect(getOnboardingNavigation({ completed: false, step: null }, '/onboarding-new/step-4')).toEqual({
      type: 'record-step',
      step: '/onboarding-new/step-4',
    });
  });

  it('moves someone on a cut screen to the next screen in the flow', () => {
    expect(getOnboardingNavigation({ completed: false, step: null }, '/onboarding-new/step-5')).toEqual({
      type: 'replace',
      href: '/onboarding-new/step-7',
    });
  });

  it('resumes a saved cut step at the next kept step', () => {
    expect(getOnboardingNavigation({ completed: false, step: '/onboarding-new/step-13' }, '/')).toEqual({
      type: 'replace',
      href: '/onboarding-new/step-20',
    });
  });

  it('sends an unfinished user with an old-flow step to the new flow', () => {
    expect(getOnboardingNavigation({ completed: false, step: '/onboarding/step-5' }, '/')).toEqual({
      type: 'replace',
      href: '/onboarding-new',
    });
  });
});
