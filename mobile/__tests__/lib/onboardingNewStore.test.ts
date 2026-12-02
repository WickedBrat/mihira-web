import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

type Store = typeof import('@/lib/onboardingNewStore');

// A fresh copy of the module stands in for an app restart: in-memory answers are gone and only
// what was saved on the phone can come back.
function loadFreshStore(): Store {
  let store: Store | undefined;
  jest.isolateModules(() => {
    store = require('@/lib/onboardingNewStore') as Store;
  });
  return store!;
}

describe('onboardingNewStore persistence', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('keeps the name and a 7:30 reminder chosen mid-flow across a restart', async () => {
    const before = loadFreshStore();
    await before.setOnboardingNewData({ name: 'Asha' });
    await before.setOnboardingNewData({ alignMinutes: 7 * 60 + 30, alignMode: 'suggested' });

    const after = loadFreshStore();
    expect(after.getOnboardingNewData().name).toBe('');
    await after.hydrateOnboardingNewData();

    expect(after.getOnboardingNewData()).toMatchObject({
      name: 'Asha',
      alignMinutes: 450,
      alignMode: 'suggested',
    });
  });

  it('restores the vow and dates as real Date objects', async () => {
    const before = loadFreshStore();
    await before.setOnboardingNewData({
      vow: 'seed',
      birthDate: new Date(1994, 4, 17),
      birthTime: new Date(2000, 0, 1, 6, 45),
    });

    const after = loadFreshStore();
    await after.hydrateOnboardingNewData();
    const data = after.getOnboardingNewData();

    expect(data.vow).toBe('seed');
    expect(data.birthDate).toBeInstanceOf(Date);
    expect(data.birthDate.getFullYear()).toBe(1994);
    expect(data.birthTime.getHours()).toBe(6);
    expect(data.birthTime.getMinutes()).toBe(45);
  });

  it('starts from the defaults when nothing was saved', async () => {
    const store = loadFreshStore();
    await store.hydrateOnboardingNewData();

    expect(store.getOnboardingNewData()).toMatchObject({ name: '', vow: 'growth', alignMinutes: 374 });
  });

  it('lets answers given before loading finished win over the saved copy', async () => {
    await loadFreshStore().setOnboardingNewData({ name: 'Asha', vow: 'mastery' });

    const store = loadFreshStore();
    await store.setOnboardingNewData({ name: 'Bina' });
    await store.hydrateOnboardingNewData();

    expect(store.getOnboardingNewData()).toMatchObject({ name: 'Bina', vow: 'mastery' });
  });

  it('ignores a corrupt saved copy', async () => {
    await AsyncStorage.setItem('@mihira/onboarding-new-data:v1', '{not json');

    const store = loadFreshStore();
    await store.hydrateOnboardingNewData();

    expect(store.getOnboardingNewData().name).toBe('');
  });

  it('reset clears the saved answers so a restart starts over', async () => {
    const store = loadFreshStore();
    await store.setOnboardingNewData({ name: 'Asha' });
    await store.resetOnboardingNewData();

    expect(store.getOnboardingNewData().name).toBe('');
    await expect(AsyncStorage.getItem('@mihira/onboarding-new-data:v1')).resolves.toBeNull();

    const after = loadFreshStore();
    await after.hydrateOnboardingNewData();
    expect(after.getOnboardingNewData().name).toBe('');
  });
});
