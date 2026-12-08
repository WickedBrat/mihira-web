// The signed-in person's birth Moon (nakshatra and sign), from the profile's birth details.
import { useMemo } from 'react';
import { birthMoonOf, type BirthMoon } from '@core/vedic/personalDay';
import { useProfile } from '@/features/profile/useProfile';
import { useBirthCoords } from '@/features/profile/useBirthCoords';

export interface BirthMoonState {
  birth: BirthMoon | null;
  /** True once the profile has loaded without a birth date. */
  missing: boolean;
}

export function useBirthMoon(): BirthMoonState {
  const { profile, isLoaded } = useProfile();
  const coords = useBirthCoords(profile.birth_place);
  return useMemo(() => {
    const birth = birthMoonOf(profile.birth_dt, coords);
    return { birth, missing: isLoaded && !birth };
  }, [coords, isLoaded, profile.birth_dt]);
}
