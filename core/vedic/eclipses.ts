// core/vedic/eclipses.ts
// Solar and lunar eclipses for the Sacred Timing calendar: global type and greatest eclipse,
// local visibility and contact times at a place, and the sutak (Drik Panchang's rule).
//
// Positions come from preciseEphemeris.ts (Sun VSOP87 truncation; Moon Meeus ch. 47 longitude,
// latitude and distance). Lunar eclipses: Moon against the Earth's shadow with Danjon's 1%
// atmospheric enlargement. Solar eclipses: topocentric Sun and Moon discs at the place.
// Checked against NASA's 2021–2030 eclipse tables and Drik Panchang's city pages
// (__tests__/vedic/eclipses.test.ts).
import {
  jdeOf, norm360, nutationLongitudeArcsec, preciseMoonLatitudeDistance, preciseMoonLongitude,
  preciseSunLongitude, sunDistanceAu,
} from './preciseEphemeris';
import { newMoonsBetween, preciseSunriseSunset, solveElongation, type Place } from './panchang';
import { addDays, localDateOf, localIso } from './localTime';

const DEG = Math.PI / 180;
const MIN = 60000;
const HOUR = 3600000;
const DAY = 86400000;
const EARTH_RADIUS_KM = 6378.14;
const AU_KM = 149597870.7;
const SUN_RADIUS_KM = 696000; // 959.63" at 1 AU
/** Moon radius in Earth radii: NASA's value for the outer (penumbral/partial) contacts. */
const MOON_K = 0.2725076;
const SYNODIC_MS = 29.530588853 * DAY;

export type EclipseKind = 'solar' | 'lunar';
export type SolarType = 'total' | 'annular' | 'partial';
export type LunarType = 'total' | 'partial' | 'penumbral';

export interface EclipseContact {
  name: string;
  /** Local time with offset, to the minute. */
  at: string;
}

export interface LocalEclipse {
  /** Visible from the place (any umbral phase for a lunar eclipse; any phase for penumbral-only or solar). */
  visible: boolean;
  /** What is seen at the place: e.g. a total lunar eclipse already under way at moonrise is "total". */
  type: SolarType | LunarType | null;
  /** Visible part at the place, local times. Null when not visible. */
  start: string | null;
  end: string | null;
  maximum: string | null;
  /** "moonrise" / "moonset" / "sunrise" / "sunset" when the visible part is cut by the horizon. */
  startsWith: string | null;
  endsWith: string | null;
  /** Solar: local magnitude at maximum (fraction of the Sun's diameter covered). */
  magnitude: number | null;
}

export interface Sutak {
  start: string;
  end: string;
  /** Sutak for children, the elderly and the sick (one prahar before the eclipse's prahar). */
  vulnerableStart: string;
  rule: string;
}

export interface EclipseResult {
  kind: EclipseKind;
  /** Global type (NASA's classification). */
  type: SolarType | LunarType;
  /** e.g. "Total Lunar Eclipse (Chandra Grahan)". */
  name: string;
  /** Local date: the start of the visible part when visible, else of greatest eclipse. */
  date: string;
  /** Greatest eclipse, local time. */
  greatest: string;
  /** Lunar: umbral magnitude (negative for penumbral). Solar: geocentric estimate. */
  magnitude: number;
  /** Lunar: P1, U1, U2, greatest, U3, U4, P4 (those that occur). Solar: empty (global contacts vary by place). */
  contacts: EclipseContact[];
  local: LocalEclipse;
  /** Null when not visible at the place, or for a penumbral-only lunar eclipse. */
  sutak: Sutak | null;
  source: string;
}

// ---------------------------------------------------------------------------
// Positions

interface Body { ra: number; dec: number; distKm: number }

function meanObliquity(jde: number): number {
  const T = (jde - 2451545) / 36525;
  return 23.439291111 - 0.0130042 * T - 1.64e-7 * T * T + 5.04e-7 * T ** 3;
}

function eclToEq(lon: number, lat: number, eps: number): { ra: number; dec: number } {
  const l = lon * DEG, b = lat * DEG, e = eps * DEG;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  return { ra: norm360(ra / DEG), dec: dec / DEG };
}

/** Apparent geocentric ecliptic positions of Sun and Moon (nutation in longitude included). */
function ecliptic(ms: number) {
  const jde = jdeOf(ms);
  const nut = nutationLongitudeArcsec(jde) / 3600;
  const sunLon = norm360(preciseSunLongitude(jde) + nut);
  const { latitude, distanceKm } = preciseMoonLatitudeDistance(jde);
  const moonLon = norm360(preciseMoonLongitude(jde) + nut);
  const sunDist = sunDistanceAu(jde) * AU_KM;
  return { jde, sunLon, sunDist, moonLon, moonLat: latitude, moonDist: distanceKm };
}

function bodies(ms: number): { sun: Body; moon: Body; jde: number } {
  const e = ecliptic(ms);
  const eps = meanObliquity(e.jde);
  return {
    jde: e.jde,
    sun: { ...eclToEq(e.sunLon, 0, eps), distKm: e.sunDist },
    moon: { ...eclToEq(e.moonLon, e.moonLat, eps), distKm: e.moonDist },
  };
}

function gmstDeg(ms: number): number {
  const jd = ms / DAY + 2440587.5;
  const T = (jd - 2451545) / 36525;
  return norm360(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T - T ** 3 / 38710000);
}

type Vec = [number, number, number];
const vec = (b: Body): Vec => {
  const r = b.ra * DEG, d = b.dec * DEG;
  return [b.distKm * Math.cos(d) * Math.cos(r), b.distKm * Math.cos(d) * Math.sin(r), b.distKm * Math.sin(d)];
};
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
const angle = (a: Vec, b: Vec) => {
  const c = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (norm(a) * norm(b));
  return Math.acos(Math.max(-1, Math.min(1, c))) / DEG;
};

/** Observer's geocentric position (km), equatorial frame of date (WGS-ish ellipsoid, sea level). */
function observer(ms: number, place: Place): Vec {
  const phi = place.latitude * DEG;
  const u = Math.atan(0.99664719 * Math.tan(phi));
  const rhoSin = 0.99664719 * Math.sin(u);
  const rhoCos = Math.cos(u);
  const theta = (gmstDeg(ms) + place.longitude) * DEG;
  return [EARTH_RADIUS_KM * rhoCos * Math.cos(theta), EARTH_RADIUS_KM * rhoCos * Math.sin(theta), EARTH_RADIUS_KM * rhoSin];
}

/** Altitude (degrees) of a direction vector seen from the place. */
function altitude(dir: Vec, ms: number, place: Place): number {
  const ra = Math.atan2(dir[1], dir[0]);
  const dec = Math.asin(dir[2] / norm(dir));
  const H = (gmstDeg(ms) + place.longitude) * DEG - ra;
  const phi = place.latitude * DEG;
  return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) / DEG;
}

/**
 * Moon above the horizon for eclipse visibility: topocentric altitude of its centre above 0°, no
 * refraction. This is what Drik Panchang's eclipse pages use (Delhi 3 Mar 2026 moonrise 18:26 IST,
 * New York moonset 06:24 EST, both within seconds of 0°); the upper-limb rule runs ~4 minutes wide.
 */
function moonUp(ms: number, place: Place): boolean {
  const { moon } = bodies(ms);
  return altitude(sub(vec(moon), observer(ms, place)), ms, place) > 0;
}

function sunUp(ms: number, place: Place): boolean {
  const { sun } = bodies(ms);
  const top = sub(vec(sun), observer(ms, place));
  return altitude(top, ms, place) > -0.8333;
}

// ---------------------------------------------------------------------------
// Search helpers

/** Minimum of f on [a, b] (golden section to 1 s). */
function minimize(f: (t: number) => number, a: number, b: number): number {
  const g = (Math.sqrt(5) - 1) / 2;
  let c = b - g * (b - a), d = a + g * (b - a);
  let fc = f(c), fd = f(d);
  while (b - a > 1000) {
    if (fc < fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = f(c); }
    else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = f(d); }
  }
  return (a + b) / 2;
}

/** Root of f between a and b where f changes sign (bisection to 1 s). */
function root(f: (t: number) => number, a: number, b: number): number {
  let fa = f(a);
  while (b - a > 1000) {
    const m = (a + b) / 2; const fm = f(m);
    if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else b = m;
  }
  return (a + b) / 2;
}

/** Edges of where `ok` holds on [a, b] (1-minute scan, refined to 1 s): first start, last end. */
function okSpan(ok: (t: number) => boolean, a: number, b: number): { start: number; end: number } | null {
  let first: number | null = null; let last: number | null = null;
  let prev = ok(a);
  if (prev) first = a;
  for (let t = a + MIN; t <= b + MIN; t += MIN) {
    const tt = Math.min(t, b);
    const cur = ok(tt);
    if (cur && !prev && first === null) first = root((x) => (ok(x) ? 1 : -1), tt - MIN, tt);
    if (!cur && prev) last = root((x) => (ok(x) ? 1 : -1), tt - MIN, tt);
    prev = cur;
    if (tt === b) break;
  }
  if (first === null) return null;
  return { start: first, end: prev ? b : (last ?? b) };
}

// ---------------------------------------------------------------------------
// Sutak (Drik Panchang): the day (sunrise–sunset) and the night (sunset–sunrise) are each cut into
// four prahars. Sutak starts at the beginning of the prahar 3 (lunar) or 4 (solar) prahars before
// the prahar in which the eclipse is first visible; for children, the elderly and the sick, one
// prahar before. It ends when the visible eclipse ends.

function prahars(around: number, place: Place): number[] {
  const d = localDateOf(around, place.timeZone);
  const out: number[] = [];
  for (let i = -3; i <= 1; i++) {
    const day = addDays(d, i);
    const { sunrise, sunset } = preciseSunriseSunset(day, place);
    const next = preciseSunriseSunset(addDays(day, 1), place).sunrise;
    for (let k = 0; k < 4; k++) out.push(sunrise + (k * (sunset - sunrise)) / 4);
    for (let k = 0; k < 4; k++) out.push(sunset + (k * (next - sunset)) / 4);
  }
  return out.sort((a, b) => a - b);
}

function sutakFor(kind: EclipseKind, start: number, end: number, place: Place): Sutak {
  const p = prahars(start, place);
  let i = p.length - 1;
  while (i > 0 && p[i] > start) i--;
  const back = kind === 'lunar' ? 3 : 4;
  const iso = (ms: number) => localIso(ms, place.timeZone);
  return {
    start: iso(p[i - back]), end: iso(end), vulnerableStart: iso(p[i - 1]),
    rule: `Begins ${back} prahars (quarters of the day or night) before the prahar in which the eclipse becomes visible, and ends with it; for children, the elderly and the sick, one prahar before (Drik Panchang)`,
  };
}

// ---------------------------------------------------------------------------
// Lunar eclipses

interface Shadow { sep: number; umbra: number; penumbra: number; sMoon: number }

/** Moon centre to shadow centre, shadow radii and Moon semi-diameter (degrees). Danjon: ×1.01 on the Moon's parallax. */
function shadow(ms: number): Shadow {
  const e = ecliptic(ms);
  const piM = Math.asin(EARTH_RADIUS_KM / e.moonDist) / DEG;
  const piS = Math.asin(EARTH_RADIUS_KM / e.sunDist) / DEG;
  const sS = Math.asin(SUN_RADIUS_KM / e.sunDist) / DEG;
  const sMoon = Math.asin(MOON_K * EARTH_RADIUS_KM / e.moonDist) / DEG;
  const lam = (e.moonLon - (e.sunLon + 180)) * DEG;
  const b = e.moonLat * DEG;
  const sep = Math.acos(Math.cos(b) * Math.cos(lam)) / DEG;
  return { sep, umbra: 1.01 * piM - sS + piS, penumbra: 1.01 * piM + sS + piS, sMoon };
}

function lunarEclipse(fullMoon: number, place: Place): EclipseResult | null {
  const tMax = minimize((t) => shadow(t).sep, fullMoon - 4 * HOUR, fullMoon + 4 * HOUR);
  const s = shadow(tMax);
  if (s.sep >= s.penumbra + s.sMoon) return null;
  const umbralMag = (s.umbra + s.sMoon - s.sep) / (2 * s.sMoon);
  const type: LunarType = s.sep < s.umbra - s.sMoon ? 'total' : s.sep < s.umbra + s.sMoon ? 'partial' : 'penumbral';

  const contact = (radius: (x: Shadow) => number, side: -1 | 1) => {
    const f = (t: number) => { const x = shadow(t); return x.sep - radius(x); };
    return side < 0 ? root(f, tMax - 6 * HOUR, tMax) : root(f, tMax, tMax + 6 * HOUR);
  };
  const P1 = contact((x) => x.penumbra + x.sMoon, -1);
  const P4 = contact((x) => x.penumbra + x.sMoon, 1);
  const U1 = type !== 'penumbral' ? contact((x) => x.umbra + x.sMoon, -1) : null;
  const U4 = type !== 'penumbral' ? contact((x) => x.umbra + x.sMoon, 1) : null;
  const U2 = type === 'total' ? contact((x) => x.umbra - x.sMoon, -1) : null;
  const U3 = type === 'total' ? contact((x) => x.umbra - x.sMoon, 1) : null;

  const iso = (ms: number) => localIso(ms, place.timeZone);
  const contacts: EclipseContact[] = [
    { name: 'Penumbral phase begins', at: P1 },
    ...(U1 !== null ? [{ name: 'Partial phase begins', at: U1 }] : []),
    ...(U2 !== null ? [{ name: 'Total phase begins', at: U2 }] : []),
    { name: 'Greatest eclipse', at: tMax },
    ...(U3 !== null ? [{ name: 'Total phase ends', at: U3 }] : []),
    ...(U4 !== null ? [{ name: 'Partial phase ends', at: U4 }] : []),
    { name: 'Penumbral phase ends', at: P4 },
  ].map((c) => ({ name: c.name, at: iso(c.at) }));

  // Visible part: the umbral phase while the Moon is up (the whole eclipse for a penumbral one).
  const a = U1 ?? P1; const b = U4 ?? P4;
  const span = okSpan((t) => moonUp(t, place), a, b);
  let local: LocalEclipse = { visible: false, type: null, start: null, end: null, maximum: null, startsWith: null, endsWith: null, magnitude: null };
  let sutak: Sutak | null = null;
  if (span) {
    const seenTotal = U2 !== null && U3 !== null && span.start < U3 && span.end > U2;
    const max = Math.min(Math.max(tMax, span.start), span.end);
    local = {
      visible: true,
      type: type === 'penumbral' ? 'penumbral' : seenTotal ? 'total' : 'partial',
      start: iso(span.start), end: iso(span.end), maximum: iso(max),
      startsWith: span.start > a + 1000 ? 'moonrise' : null,
      endsWith: span.end < b - 1000 ? 'moonset' : null,
      magnitude: null,
    };
    if (type !== 'penumbral') sutak = sutakFor('lunar', span.start, span.end, place);
  }
  const typeName = type[0].toUpperCase() + type.slice(1);
  return {
    kind: 'lunar', type, name: `${typeName} Lunar Eclipse (Chandra Grahan)`,
    date: localDateOf(span ? span.start : tMax, place.timeZone),
    greatest: iso(tMax), magnitude: Math.round(umbralMag * 1000) / 1000, contacts, local, sutak,
    source: 'Moon against the Earth\'s umbra and penumbra (Danjon enlargement), precise Moon (Meeus ch. 47); visibility from the Moon\'s altitude at the place; sutak by Drik Panchang\'s prahar rule',
  };
}

// ---------------------------------------------------------------------------
// Solar eclipses

function geoSolar(ms: number) {
  const { sun, moon } = bodies(ms);
  const vs = vec(sun), vm = vec(moon);
  const sep = angle(vs, vm);
  const piM = Math.asin(EARTH_RADIUS_KM / moon.distKm) / DEG;
  const piS = Math.asin(EARTH_RADIUS_KM / sun.distKm) / DEG;
  const sM = Math.asin(MOON_K * EARTH_RADIUS_KM / moon.distKm) / DEG;
  const sS = Math.asin(SUN_RADIUS_KM / sun.distKm) / DEG;
  return { sep, piM, piS, sM, sS, moonDist: moon.distKm, sunDist: sun.distKm };
}

function topoSolar(ms: number, place: Place) {
  const { sun, moon } = bodies(ms);
  const o = observer(ms, place);
  const ts = sub(vec(sun), o), tm = sub(vec(moon), o);
  return {
    sep: angle(ts, tm),
    sM: Math.asin(MOON_K * EARTH_RADIUS_KM / norm(tm)) / DEG,
    sS: Math.asin(SUN_RADIUS_KM / norm(ts)) / DEG,
  };
}

function solarEclipse(newMoon: number, place: Place): EclipseResult | null {
  const tMax = minimize((t) => geoSolar(t).sep, newMoon - 4 * HOUR, newMoon + 4 * HOUR);
  const g = geoSolar(tMax);
  // Somewhere on Earth the discs touch when the geocentric separation is below this.
  if (g.sep >= g.piM - g.piS + g.sM + g.sS) return null;
  // Central when the shadow axis meets the Earth; total if the Moon (seen from the surface
  // under it, about one Earth radius nearer) is larger than the Sun.
  const central = g.sep < g.piM - g.piS;
  const sMSurface = Math.asin(MOON_K * EARTH_RADIUS_KM / (g.moonDist - EARTH_RADIUS_KM)) / DEG;
  const type: SolarType = !central ? 'partial' : sMSurface > g.sS ? 'total' : 'annular';
  const magnitude = central ? sMSurface / g.sS : (g.piM - g.piS + g.sM + g.sS - g.sep) / (2 * g.sS);

  const iso = (ms: number) => localIso(ms, place.timeZone);
  // Local: discs overlap and the Sun is up, searched over ±5 h of greatest eclipse.
  const overlap = (t: number) => { const x = topoSolar(t, place); return x.sep < x.sM + x.sS; };
  const window = okSpan(overlap, tMax - 5 * HOUR, tMax + 5 * HOUR);
  let local: LocalEclipse = { visible: false, type: null, start: null, end: null, maximum: null, startsWith: null, endsWith: null, magnitude: null };
  let sutak: Sutak | null = null;
  let localStart: number | null = null;
  if (window) {
    const seen = okSpan((t) => sunUp(t, place), window.start, window.end);
    if (seen) {
      const tLocal = minimize((t) => topoSolar(t, place).sep, window.start, window.end);
      const max = Math.min(Math.max(tLocal, seen.start), seen.end);
      const x = topoSolar(max, place);
      const mag = (x.sM + x.sS - x.sep) / (2 * x.sS);
      const ltype: SolarType = x.sep < Math.abs(x.sM - x.sS) ? (x.sM > x.sS ? 'total' : 'annular') : 'partial';
      local = {
        visible: true, type: ltype, start: iso(seen.start), end: iso(seen.end), maximum: iso(max),
        startsWith: seen.start > window.start + 1000 ? 'sunrise' : null,
        endsWith: seen.end < window.end - 1000 ? 'sunset' : null,
        magnitude: Math.round(mag * 1000) / 1000,
      };
      localStart = seen.start;
      sutak = sutakFor('solar', seen.start, seen.end, place);
    }
  }
  const typeName = type[0].toUpperCase() + type.slice(1);
  return {
    kind: 'solar', type, name: `${typeName} Solar Eclipse (Surya Grahan)`,
    date: localDateOf(localStart ?? tMax, place.timeZone),
    greatest: iso(tMax), magnitude: Math.round(magnitude * 1000) / 1000, contacts: [], local, sutak,
    source: 'Topocentric Sun and Moon discs at the place, precise Sun (VSOP87) and Moon (Meeus ch. 47); sutak by Drik Panchang\'s prahar rule',
  };
}

// ---------------------------------------------------------------------------

/** Every solar and lunar eclipse whose greatest eclipse falls in [fromMs, toMs], for a place. */
export function eclipsesBetween(fromMs: number, toMs: number, place: Place): EclipseResult[] {
  const out: EclipseResult[] = [];
  for (const nm of newMoonsBetween(fromMs - SYNODIC_MS, toMs + SYNODIC_MS)) {
    // Quick reject: an eclipse needs the Moon within about 1.6° of the ecliptic at syzygy.
    const solar = Math.abs(preciseMoonLatitudeDistance(jdeOf(nm)).latitude) < 1.65 ? solarEclipse(nm, place) : null;
    if (solar) out.push(solar);
    const fm = solveElongation(180, nm + SYNODIC_MS / 2);
    const lunar = Math.abs(preciseMoonLatitudeDistance(jdeOf(fm)).latitude) < 1.65 ? lunarEclipse(fm, place) : null;
    if (lunar) out.push(lunar);
  }
  const inRange = (e: EclipseResult) => {
    const t = Date.parse(e.greatest);
    return t >= fromMs && t <= toMs;
  };
  return out.filter(inRange).sort((a, b) => Date.parse(a.greatest) - Date.parse(b.greatest));
}

/** Eclipses whose local date (visible start, else greatest) falls in the civil year at the place. */
export function eclipsesOfYear(year: number, place: Place): EclipseResult[] {
  return eclipsesBetween(Date.UTC(year - 1, 11, 25), Date.UTC(year + 1, 0, 7), place)
    .filter((e) => e.date.startsWith(`${year}-`));
}
