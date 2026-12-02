// core/vedic/panchang.ts
// Panchang building blocks for the festival engine: precise tithi boundaries,
// new moons, lunar months (amanta / purnimanta, adhik detection), sunrise and
// sunset, tithi at local sunrise, karana (Bhadra) and nakshatra.
// Uses preciseEphemeris.ts only; nothing here changes muhurat.ts / getTithiAt.
import {
  jdeOf, norm360, preciseElongation, preciseSunLongitude,
  siderealMoonLongitude, siderealSunLongitude,
} from './preciseEphemeris';

const DAY_MS = 86400000;
const DEG = Math.PI / 180;
/** Mean synodic month (days) and mean elongation rate (deg/day). */
const SYNODIC = 29.530588853;
const ELONG_RATE = 360 / SYNODIC;

export const TITHI_NAMES_FULL = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami',
  'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi',
] as const;

export const LUNAR_MONTHS = [
  'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada',
  'Ashwin', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna',
] as const;
export type LunarMonthName = typeof LUNAR_MONTHS[number];
export type MonthConvention = 'amanta' | 'purnimanta';
export type Paksha = 'Shukla' | 'Krishna';

/** Tithi number 1–30 → name and paksha (1–15 Shukla, 16–30 Krishna). */
export function tithiName(tithi: number): { name: string; paksha: Paksha } {
  const paksha: Paksha = tithi <= 15 ? 'Shukla' : 'Krishna';
  const n = (tithi - 1) % 15;
  const name = n === 14 ? (paksha === 'Shukla' ? 'Purnima' : 'Amavasya') : TITHI_NAMES_FULL[n];
  return { name, paksha };
}

/** Tithi (1–30) in force at an instant, from the precise elongation. */
export function preciseTithiAt(ms: number): number {
  return Math.floor(preciseElongation(ms) / 12) + 1;
}

/** Signed difference a − b wrapped to (−180, 180]. */
function wrap180(deg: number): number {
  const d = norm360(deg);
  return d > 180 ? d - 360 : d;
}

/** Instant (ms) near `guessMs` at which Moon − Sun elongation equals `targetDeg`. */
export function solveElongation(targetDeg: number, guessMs: number): number {
  let t = guessMs;
  for (let i = 0; i < 30; i++) {
    const e = preciseElongation(t);
    const rate = wrap180(preciseElongation(t + 3600000) - e) * 24; // deg/day
    const dt = (wrap180(targetDeg - e) / (rate > 5 ? rate : ELONG_RATE)) * DAY_MS;
    t += dt;
    if (Math.abs(dt) < 500) break;
  }
  return t;
}

/** The new moon at or before `ms`. */
export function newMoonBefore(ms: number): number {
  const e = preciseElongation(ms);
  let nm = solveElongation(0, ms - (e / ELONG_RATE) * DAY_MS);
  if (nm > ms) nm = solveElongation(0, nm - SYNODIC * DAY_MS);
  return nm;
}

/** All new moons in [fromMs, toMs]. */
export function newMoonsBetween(fromMs: number, toMs: number): number[] {
  const out: number[] = [];
  let nm = newMoonBefore(fromMs);
  if (nm < fromMs) nm = solveElongation(0, nm + SYNODIC * DAY_MS);
  while (nm <= toMs) {
    out.push(nm);
    nm = solveElongation(0, nm + SYNODIC * DAY_MS);
  }
  return out;
}

/** Start and end of tithi `n` (1–30) of the lunation that begins at new moon `newMoonMs`. */
export function tithiSpan(newMoonMs: number, n: number): { start: number; end: number } {
  const start = n === 1 ? newMoonMs : solveElongation(12 * (n - 1), newMoonMs + (n - 1) / ELONG_RATE * 12 * DAY_MS);
  const end = solveElongation(n === 30 ? 360 : 12 * n, newMoonMs + n / ELONG_RATE * 12 * DAY_MS);
  return { start, end };
}

/** Sidereal (Lahiri) rashi 0–11 of the Sun (0 = Mesha). */
export function sunRashi(ms: number): number {
  return Math.floor(siderealSunLongitude(ms) / 30);
}

/** Instant the sidereal Sun reaches `targetDeg` (a sankranti), searched near `guessMs`. */
export function solveSunSidereal(targetDeg: number, guessMs: number): number {
  let t = guessMs;
  for (let i = 0; i < 30; i++) {
    const d = wrap180(targetDeg - siderealSunLongitude(t));
    const dt = (d / 0.9856) * DAY_MS;
    t += dt;
    if (Math.abs(dt) < 500) break;
  }
  return t;
}

/** Nakshatra index 0–26 of the Moon (3 = Rohini). */
export function nakshatraAt(ms: number): number {
  return Math.floor(siderealMoonLongitude(ms) / (360 / 27));
}

/** Yoga index 0–26 (sidereal Sun + Moon; 26 = Vaidhriti). */
export function yogaAt(ms: number): number {
  return Math.floor(norm360(siderealSunLongitude(ms) + siderealMoonLongitude(ms)) / (360 / 27));
}

/** True when the karana in force is Vishti (Bhadra). */
export function isBhadra(ms: number): boolean {
  const k = Math.floor(preciseElongation(ms) / 6); // 0–59
  return k >= 1 && k <= 56 && (k - 1) % 7 === 6;
}

// ---------------------------------------------------------------------------
// Lunar months

export interface LunarMonth {
  /** Amanta month: new moon to new moon. */
  start: number;
  end: number;
  /** Amanta name (the purnimanta name of the Shukla half is the same). */
  name: LunarMonthName;
  /** True for an adhik (extra) month: no sankranti falls inside it. */
  adhik: boolean;
}

/** Amanta lunar months whose span overlaps [fromMs, toMs]. */
export function lunarMonthsBetween(fromMs: number, toMs: number): LunarMonth[] {
  const nms = newMoonsBetween(fromMs - 32 * DAY_MS, toMs + 32 * DAY_MS);
  const months: LunarMonth[] = [];
  for (let i = 0; i + 1 < nms.length; i++) {
    const start = nms[i];
    const end = nms[i + 1];
    if (end < fromMs || start > toMs) continue;
    const rStart = sunRashi(start);
    const rEnd = sunRashi(end);
    months.push({ start, end, name: LUNAR_MONTHS[(rStart + 1) % 12], adhik: rStart === rEnd });
  }
  return months;
}

/**
 * Month label for a tithi in a given amanta month under a convention.
 * Purnimanta: the Krishna half of a regular month belongs to the NEXT regular
 * month's name; adhik months keep their amanta span in both conventions.
 */
export function monthLabel(
  month: LunarMonth, paksha: Paksha, convention: MonthConvention,
): { name: LunarMonthName; adhik: boolean } {
  if (convention === 'amanta' || paksha === 'Shukla' || month.adhik) {
    return { name: month.name, adhik: month.adhik };
  }
  const idx = LUNAR_MONTHS.indexOf(month.name);
  return { name: LUNAR_MONTHS[(idx + 1) % 12], adhik: false };
}

// ---------------------------------------------------------------------------
// Sunrise / sunset (upper limb on the horizon with standard refraction, h0 = −0.8333°)

function sunEquatorial(ms: number): { ra: number; dec: number } {
  const jde = jdeOf(ms);
  const T = (jde - 2451545) / 36525;
  const lon = preciseSunLongitude(jde) * DEG;
  const eps = (23.439291111 - 0.0130042 * T) * DEG;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lon), Math.cos(lon)) / DEG;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lon));
  return { ra: norm360(ra), dec };
}

function gmstDeg(ms: number): number {
  const jd = ms / DAY_MS + 2440587.5;
  const T = (jd - 2451545) / 36525;
  return norm360(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T - T ** 3 / 38710000);
}

/**
 * Sunrise or sunset of the solar day nearest `approxNoonMs` (local apparent
 * noon). Returns null if the Sun does not rise/set (polar day/night).
 */
function riseSet(approxNoonMs: number, lat: number, lng: number, kind: 'rise' | 'set'): number | null {
  const h0 = -0.8333 * DEG;
  const phi = lat * DEG;
  let t = approxNoonMs + (kind === 'rise' ? -6 : 6) * 3600000;
  for (let i = 0; i < 6; i++) {
    const { ra, dec } = sunEquatorial(t);
    const cosH = (Math.sin(h0) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
    if (cosH < -1 || cosH > 1) return null;
    const H = Math.acos(cosH) / DEG;
    const lha = wrap180(gmstDeg(t) + lng - ra);
    const target = kind === 'rise' ? -H : H;
    const dt = (wrap180(target - lha) / 360.9856) * DAY_MS;
    t += dt;
    if (Math.abs(dt) < 200) break;
  }
  return t;
}

export interface Place { latitude: number; longitude: number; timeZone: string }

/** Approximate local apparent noon (UTC ms) for a civil date YYYY-MM-DD at a longitude. */
function solarNoonGuess(date: string, lng: number): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 12) - (lng / 15) * 3600000;
}

/** Sunrise and sunset on a local civil date. */
export function preciseSunriseSunset(date: string, place: Place): { sunrise: number; sunset: number } {
  const noon = solarNoonGuess(date, place.longitude);
  const sunrise = riseSet(noon, place.latitude, place.longitude, 'rise');
  const sunset = riseSet(noon, place.latitude, place.longitude, 'set');
  if (sunrise === null || sunset === null) throw new Error(`No sunrise or sunset on ${date} at latitude ${place.latitude}`);
  return { sunrise, sunset };
}

/** Tithi (1–30) prevailing at local sunrise on a civil date. */
export function tithiAtSunrise(date: string, place: Place): { tithi: number; name: string; paksha: Paksha; sunrise: number } {
  const { sunrise } = preciseSunriseSunset(date, place);
  const tithi = preciseTithiAt(sunrise);
  return { tithi, ...tithiName(tithi), sunrise };
}
