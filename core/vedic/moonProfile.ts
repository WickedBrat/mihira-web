import { parseBirthDt, toJDE, toSidereal } from './ayanamsha';
import { moonTropicalLongitude } from './ephemeris';
import { birthInstantUTC, getNakshatra } from './chart';
import { SIGNS, type SignName } from './types';

export interface MoonProfile {
  nakshatra: string;
  rashi: SignName;
}

/** Moon nakshatra and rashi at a UTC instant. */
export function moonProfileAt(utcMs: number): MoonProfile {
  const d = new Date(utcMs);
  const hourUT = d.getUTCHours() + d.getUTCMinutes() / 60;
  const jde = toJDE(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), hourUT);
  const moonSid = toSidereal(moonTropicalLongitude(jde), jde);
  return {
    nakshatra: getNakshatra(moonSid),
    rashi: SIGNS[Math.floor(moonSid / 30) % 12] ?? 'Aries',
  };
}

/**
 * Moon profile from a `DD/MM/YYYY, h:mm AM/PM` birth string. With the birthplace's coordinates
 * the time is read in that place's time zone; without them, in the device's time zone.
 */
export function deriveMoonProfileFromBirthDt(
  birthDt: string,
  birthCoords?: { lat: number; lng: number } | null
): MoonProfile | null {
  if (!birthDt) return null;

  try {
    const { year, month, day, hour, minute } = parseBirthDt(birthDt);
    const utcMs = birthCoords
      ? birthInstantUTC(year, month, day, hour, minute, birthCoords.lat, birthCoords.lng)
      : new Date(year, month - 1, day, hour, minute).getTime();
    if (Number.isNaN(utcMs)) return null;
    return moonProfileAt(utcMs);
  } catch {
    return null;
  }
}
