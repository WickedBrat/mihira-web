import AsyncStorage from '@react-native-async-storage/async-storage';
import { ONBOARDING_NEW_DATA_KEY, onboardingBirthDt, savedOnboardingBirthDt } from '@/lib/onboardingNewStore';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

const DATE = new Date(1994, 6, 21);
const TIME = new Date(2000, 0, 1, 5, 40);

describe('onboardingBirthDt', () => {
  it('uses the time given', () => {
    expect(onboardingBirthDt({ birthDate: DATE, birthTime: TIME, unknownBirthTime: false })).toBe('21/07/1994, 5:40 AM');
  });

  it('reads an unknown time as midday', () => {
    expect(onboardingBirthDt({ birthDate: DATE, birthTime: TIME, unknownBirthTime: true })).toBe('21/07/1994, 12:00 PM');
  });
});

describe('savedOnboardingBirthDt', () => {
  beforeEach(() => AsyncStorage.clear());

  it('reads the birth date saved on the phone, at midday when the time was unknown', async () => {
    await AsyncStorage.setItem(ONBOARDING_NEW_DATA_KEY, JSON.stringify({
      birthDate: DATE.toISOString(), birthTime: TIME.toISOString(), unknownBirthTime: true,
    }));
    expect(await savedOnboardingBirthDt()).toBe('21/07/1994, 12:00 PM');
  });

  it('is empty when no birth date was saved', async () => {
    expect(await savedOnboardingBirthDt()).toBe('');
    await AsyncStorage.setItem(ONBOARDING_NEW_DATA_KEY, JSON.stringify({ name: 'A' }));
    expect(await savedOnboardingBirthDt()).toBe('');
  });
});
