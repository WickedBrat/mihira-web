import { toJDE, toSidereal, parseBirthDt } from './ayanamsha';
import {
  sunTropicalLongitude, moonTropicalLongitude, rahuTropicalLongitude,
  planetTropicalLongitude, ascendantTropical,
} from './ephemeris';
import { signIndex, signName, wholeSignHouse } from './houses';
import { getCurrentDasha } from './dasha';
import { timeZoneForCoordinates, utcOffsetMinutes } from './timeZone';
import { SIGNS, type BirthChart, type PlanetName, type PlanetPosition } from './types';

/**
 * UTC instant (ms) of a wall-clock birth time at a place. Uses the place's real time zone
 * (e.g. IST is +5:30, not the +5:08 that Delhi's longitude gives), including DST and
 * historical offsets. Falls back to local mean time (longitude / 15) if the lookup fails.
 */
export function birthInstantUTC(
  year: number, month: number, day: number, hour: number, minute: number,
  lat: number, lng: number
): number {
  const wallAsUTC = Date.UTC(year, month - 1, day, hour, minute);
  try {
    const tz = timeZoneForCoordinates(lat, lng);
    // The offset depends on the instant; one refinement settles it except inside a DST gap.
    let utc = wallAsUTC - utcOffsetMinutes(wallAsUTC, tz) * 60000;
    utc = wallAsUTC - utcOffsetMinutes(utc, tz) * 60000;
    return utc;
  } catch {
    return wallAsUTC - (lng / 15) * 3600000;
  }
}

export async function buildBirthChart(
  birthDt: string,
  lat: number,
  lng: number
): Promise<BirthChart> {
  const { year, month, day, hour, minute } = parseBirthDt(birthDt);
  const utc = new Date(birthInstantUTC(year, month, day, hour, minute, lat, lng));
  const hourUT = utc.getUTCHours() + utc.getUTCMinutes() / 60;
  const jde = toJDE(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate(), hourUT);

  const sunSid    = toSidereal(sunTropicalLongitude(jde), jde);
  const moonSid   = toSidereal(moonTropicalLongitude(jde), jde);
  const rahuSid   = toSidereal(rahuTropicalLongitude(jde), jde);
  const ketuSid   = ((rahuSid + 180) % 360 + 360) % 360;
  const mercSid   = toSidereal(planetTropicalLongitude(jde, 'Mercury'), jde);
  const venusSid  = toSidereal(planetTropicalLongitude(jde, 'Venus'),   jde);
  const marsSid   = toSidereal(planetTropicalLongitude(jde, 'Mars'),    jde);
  const jupSid    = toSidereal(planetTropicalLongitude(jde, 'Jupiter'), jde);
  const satSid    = toSidereal(planetTropicalLongitude(jde, 'Saturn'),  jde);
  const ascSid    = toSidereal(ascendantTropical(jde, lat, lng), jde);

  const lagnaSignIdx = signIndex(ascSid);
  const lagna = SIGNS[lagnaSignIdx];

  const raw: { name: PlanetName; lng: number }[] = [
    { name: 'Sun',     lng: sunSid   },
    { name: 'Moon',    lng: moonSid  },
    { name: 'Mercury', lng: mercSid  },
    { name: 'Venus',   lng: venusSid },
    { name: 'Mars',    lng: marsSid  },
    { name: 'Jupiter', lng: jupSid   },
    { name: 'Saturn',  lng: satSid   },
    { name: 'Rahu',    lng: rahuSid  },
    { name: 'Ketu',    lng: ketuSid  },
  ];

  const planets: PlanetPosition[] = raw.map(({ name, lng }) => ({
    name,
    longitude: lng,
    sign: signName(lng),
    house: wholeSignHouse(signIndex(lng), lagnaSignIdx),
  }));

  const birthDate = utc;
  const nakshatra = getNakshatra(moonSid);
  const currentDasha = getCurrentDasha(moonSid, birthDate, new Date());

  return { lagna, lagnaLongitude: ascSid, planets, nakshatra, currentDasha };
}

export const NAKSHATRAS = [
  'Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra',
  'Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni',
  'Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha',
  'Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishtha',
  'Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati',
];

export function getNakshatra(moonSidLng: number): string {
  const idx = Math.floor(moonSidLng / (360 / 27));
  return NAKSHATRAS[idx % 27];
}
