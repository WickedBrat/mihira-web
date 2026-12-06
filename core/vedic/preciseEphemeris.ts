// core/vedic/preciseEphemeris.ts
// Higher-accuracy Sun and Moon longitudes for the festival / panchang engine ONLY.
// The older, shorter series in ephemeris.ts stays as it is, so getTithiAt and the
// muhurat code keep their current results.
//
// Moon: Meeus, "Astronomical Algorithms" (2nd ed.) ch. 47 — full 59-term ELP-2000/82
//       truncation for longitude plus the A1/A2 and L'−F additive terms (~10").
// Sun:  heliocentric Earth from the truncated VSOP87 series of Meeus Appendix III
//       (ch. 32/25), FK5 correction and annual aberration (~1").
// Longitudes are referred to the mean equinox of date. Nutation shifts Sun and
// Moon equally, so it cancels in the tithi elongation; it is added back only for
// sidereal (Lahiri) longitudes, see siderealOf below.

const DEG = Math.PI / 180;

export function norm360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** ΔT (TT − UT) in seconds. ~69.2 s through the late 2020s (IERS); slow drift is negligible here. */
export const DELTA_T_SECONDS = 69.2;

/** Julian Ephemeris Day (TT) for an instant. */
export function jdeOf(date: Date | number): number {
  const ms = typeof date === 'number' ? date : date.getTime();
  return ms / 86400000 + 2440587.5 + DELTA_T_SECONDS / 86400;
}

/** Inverse of jdeOf: epoch milliseconds (UT) for a JDE. */
export function msOfJde(jde: number): number {
  return (jde - 2440587.5 - DELTA_T_SECONDS / 86400) * 86400000;
}

// ---------------------------------------------------------------------------
// Sun (VSOP87, Earth heliocentric longitude, Meeus Appendix III truncation)
// Each row: [A (1e-8 rad), B (rad), C (rad / millennium)]
type Vsop = readonly (readonly [number, number, number])[];

const L0: Vsop = [
  [175347046, 0, 0], [3341656, 4.6692568, 6283.07585], [34894, 4.6261, 12566.1517],
  [3497, 2.7441, 5753.3849], [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715],
  [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097], [1324, 0.7425, 11506.7698],
  [1273, 2.0371, 529.691], [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927],
  [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694],
  [753, 2.533, 5507.553], [505, 4.583, 18849.228], [492, 4.205, 775.523],
  [357, 2.92, 0.067], [317, 5.849, 11790.629], [284, 1.899, 796.298],
  [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314],
  [205, 1.869, 5573.143], [202, 2.458, 6069.777], [156, 0.833, 213.299],
  [132, 3.411, 2942.463], [126, 1.083, 20.775], [115, 0.645, 0.98],
  [103, 0.636, 4694.003], [102, 0.976, 15720.839], [102, 4.267, 7.114],
  [99, 6.21, 2146.17], [98, 0.68, 155.42], [86, 5.98, 161000.69],
  [85, 1.3, 6275.96], [85, 3.67, 71430.7], [80, 1.81, 17260.15],
  [79, 3.04, 12036.46], [75, 1.76, 5088.63], [74, 3.5, 3154.69],
  [74, 4.68, 801.82], [70, 0.83, 9437.76], [62, 3.98, 8827.39],
  [61, 1.82, 7084.9], [57, 2.78, 6286.6], [56, 4.39, 14143.5],
  [56, 3.47, 6279.55], [52, 0.19, 12139.55], [52, 1.33, 1748.02],
  [51, 0.28, 5856.48], [49, 0.49, 1194.45], [41, 5.37, 8429.24],
  [41, 2.4, 19651.05], [39, 6.17, 10447.39], [37, 6.04, 10213.29],
  [37, 2.57, 1059.38], [36, 1.71, 2352.87], [36, 1.78, 6812.77],
  [33, 0.59, 17789.85], [30, 0.44, 83996.85], [30, 2.74, 1349.87],
  [25, 3.16, 4690.48],
];
const L1: Vsop = [
  [628331966747, 0, 0], [206059, 2.678235, 6283.07585], [4303, 2.6351, 12566.1517],
  [425, 1.59, 3.523], [119, 5.796, 26.298], [109, 2.966, 1577.344],
  [93, 2.59, 18849.23], [72, 1.14, 529.69], [68, 1.87, 398.15],
  [67, 4.41, 5507.55], [59, 2.89, 5223.69], [56, 2.17, 155.42],
  [45, 0.4, 796.3], [36, 0.47, 775.52], [29, 2.65, 7.11],
  [21, 5.34, 0.98], [19, 1.85, 5486.78], [19, 4.97, 213.3],
  [17, 2.99, 6275.96], [16, 0.03, 2544.31], [16, 1.43, 2146.17],
  [15, 1.21, 10977.08], [12, 2.83, 1748.02], [12, 3.26, 5088.63],
  [12, 5.27, 1194.45], [12, 2.08, 4694.0], [11, 0.77, 553.57],
  [10, 1.3, 6286.6], [10, 4.24, 1349.87], [9, 2.7, 242.73],
  [9, 5.64, 951.72], [8, 5.3, 2352.87], [6, 2.65, 9437.76],
  [6, 4.67, 4690.48],
];
const L2: Vsop = [
  [52919, 0, 0], [8720, 1.0721, 6283.0758], [309, 0.867, 12566.152],
  [27, 0.05, 3.52], [16, 5.19, 26.3], [16, 3.68, 155.42],
  [10, 0.76, 18849.23], [9, 2.06, 77713.77], [7, 0.83, 775.52],
  [5, 4.66, 1577.34], [4, 1.03, 7.11], [4, 3.44, 5573.14],
  [3, 5.14, 796.3], [3, 6.05, 5507.55], [3, 1.19, 242.73],
  [3, 6.12, 529.69], [3, 0.31, 398.15], [3, 2.28, 553.57],
  [2, 4.38, 5223.69], [2, 3.75, 0.98],
];
const L3: Vsop = [
  [289, 5.844, 6283.076], [35, 0, 0], [17, 5.49, 12566.15],
  [3, 5.2, 155.42], [1, 4.72, 3.52], [1, 5.3, 18849.23], [1, 5.97, 242.73],
];
const L4: Vsop = [[114, 3.142, 0], [8, 4.13, 6283.08], [1, 3.84, 12566.15]];
const L5: Vsop = [[1, 3.14, 0]];

function vsopSum(series: Vsop, tau: number): number {
  let s = 0;
  for (const [a, b, c] of series) s += a * Math.cos(b + c * tau);
  return s;
}

/**
 * Sun's geocentric longitude (degrees) referred to the MEAN equinox of date,
 * including FK5 correction and aberration but excluding nutation.
 */
export function preciseSunLongitude(jde: number): number {
  const tau = (jde - 2451545.0) / 365250;
  const L = (vsopSum(L0, tau) + vsopSum(L1, tau) * tau + vsopSum(L2, tau) * tau ** 2 +
    vsopSum(L3, tau) * tau ** 3 + vsopSum(L4, tau) * tau ** 4 + vsopSum(L5, tau) * tau ** 5) / 1e8;
  const helio = L / DEG;
  const geo = helio + 180;
  const fk5 = -0.09033 / 3600;
  // Earth–Sun distance only matters for aberration; R ≈ 1 ± 0.017 changes it by < 0.4".
  const T = tau * 10;
  const M = (357.52911 + 35999.05029 * T) * DEG;
  const e = 0.016708634 - 0.000042037 * T;
  const R = 1.000001018 * (1 - e * e) / (1 + e * Math.cos(M + (1.914602 * Math.sin(M)) * DEG));
  const aberration = -20.4898 / 3600 / R;
  return norm360(geo + fk5 + aberration);
}

// ---------------------------------------------------------------------------
// Moon (Meeus ch. 47, table 47.A, longitude column). Row: [D, M, M', F, Σl coeff (1e-6 deg)]
const MOON_L: readonly (readonly [number, number, number, number, number])[] = [
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314],
  [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332],
  [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322],
  [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
  [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528],
  [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034],
  [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888], [2, 1, 0, 0, -6766],
  [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
  [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665],
  [0, 1, -2, 0, -2689], [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390],
  [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236], [0, 1, 2, 0, -2120],
  [0, 2, 0, 0, -2069], [2, -2, -1, 0, 2048], [2, 0, 1, -2, -1773],
  [2, 0, 0, 2, -1595], [4, -1, -1, 0, 1215], [0, 0, 2, 2, -1110],
  [3, 0, -1, 0, -892], [2, 1, 1, 0, -810], [4, -1, -2, 0, 759],
  [0, 2, -1, 0, -713], [2, 2, -1, 0, -700], [2, 1, -2, 0, 691],
  [2, -1, 0, -2, 596], [4, 0, 1, 0, 549], [0, 0, 4, 0, 537],
  [4, -1, 0, 0, 520], [1, 0, -2, 0, -487], [2, 1, 0, -2, -399],
  [0, 0, 2, -2, -381], [1, 1, 1, 0, 351], [3, 0, -2, 0, -340],
  [4, 0, -3, 0, 330], [2, -1, 2, 0, 327], [0, 2, 1, 0, -323],
  [1, 1, -1, 0, 299], [2, 0, 3, 0, 294],
];

/** Moon's geocentric longitude (degrees), mean equinox of date (no nutation). */
export function preciseMoonLongitude(jde: number): number {
  const T = (jde - 2451545.0) / 36525;
  const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000;
  const A1 = 119.75 + 131.849 * T;
  const A2 = 53.09 + 479264.29 * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;

  let sl = 0;
  for (const [d, m, mp, f, c] of MOON_L) {
    const arg = (d * D + m * M + mp * Mp + f * F) * DEG;
    const eFactor = m === 0 ? 1 : (Math.abs(m) === 1 ? E : E * E);
    sl += c * eFactor * Math.sin(arg);
  }
  sl += 3958 * Math.sin(A1 * DEG) + 1962 * Math.sin((Lp - F) * DEG) + 318 * Math.sin(A2 * DEG);
  return norm360(Lp + sl / 1e6);
}

/** Moon − Sun elongation (degrees, 0–360) at an instant: the quantity tithis are cut from. */
export function preciseElongation(date: Date | number): number {
  const jde = jdeOf(date);
  return norm360(preciseMoonLongitude(jde) - preciseSunLongitude(jde));
}

// ---------------------------------------------------------------------------
// Nutation in longitude (Meeus ch. 22, low-accuracy form, ~0.5").
export function nutationLongitudeArcsec(jde: number): number {
  const T = (jde - 2451545.0) / 36525;
  const omega = (125.04452 - 1934.136261 * T) * DEG;
  const L = (280.4665 + 36000.7698 * T) * DEG;
  const Lp = (218.3165 + 481267.8813 * T) * DEG;
  return -17.2 * Math.sin(omega) - 1.32 * Math.sin(2 * L) - 0.23 * Math.sin(2 * Lp) + 0.21 * Math.sin(2 * omega);
}

// ---------------------------------------------------------------------------
// Lahiri (Chitrapaksha) ayanamsha. Base: the Swiss Ephemeris SE_SIDM_LAHIRI value
// (23.245524743° at JD 2435553.5) carried forward with IAU 2006 general precession.
const LAHIRI_T0 = (2435553.5 - 2451545.0) / 36525;
const LAHIRI_AT_T0 = 23.250182778 - 0.004658035;
function precessionArcsec(T: number): number {
  return 5028.796195 * T + 1.1054348 * T * T + 0.00007964 * T ** 3;
}

/** Mean Lahiri ayanamsha (degrees) at a JDE (Swiss Ephemeris definition). */
export function preciseLahiri(jde: number): number {
  const T = (jde - 2451545.0) / 36525;
  return LAHIRI_AT_T0 + (precessionArcsec(T) - precessionArcsec(LAHIRI_T0)) / 3600;
}

/**
 * Sidereal longitudes are taken as APPARENT tropical longitude (nutation
 * included) minus the mean Lahiri ayanamsha plus a 22" offset. That pairing and
 * the offset were calibrated on Drik Panchang's Makar Sankranti moments for
 * New Delhi (14 Jan 2026 15:13 IST, 14 Jan 2027 21:14 IST): the nutation term
 * explains the 4-minute year-to-year difference, the constant the rest.
 * It moves sankrantis by minutes only; tithis do not depend on it.
 */
const DRIK_AYANAMSHA_OFFSET_ARCSEC = 22.0;

function siderealOf(tropicalMeanDeg: number, jde: number): number {
  return norm360(
    tropicalMeanDeg + nutationLongitudeArcsec(jde) / 3600 - preciseLahiri(jde) - DRIK_AYANAMSHA_OFFSET_ARCSEC / 3600,
  );
}

/** Sidereal (Lahiri) Sun longitude (degrees) at an instant. */
export function siderealSunLongitude(date: Date | number): number {
  const jde = jdeOf(date);
  return siderealOf(preciseSunLongitude(jde), jde);
}

/** Sidereal (Lahiri) Moon longitude (degrees) at an instant. */
export function siderealMoonLongitude(date: Date | number): number {
  const jde = jdeOf(date);
  return siderealOf(preciseMoonLongitude(jde), jde);
}

// ---------------------------------------------------------------------------
// Moon latitude and distance (Meeus ch. 47, tables 47.A distance column and 47.B), for the
// eclipse finder only. Added after the festival engine; nothing above uses them.

// Row: [D, M, M', F, Σb coeff (1e-6 deg)]
const MOON_B: readonly (readonly [number, number, number, number, number])[] = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211],
  [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794],
  [0, 0, 0, 3, -1749], [0, 1, -1, 1, -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475],
  [0, 1, 1, -1, -1410], [0, 1, 0, -1, -1344], [1, 0, 0, -1, -1335], [0, 0, 3, 1, 1107],
  [4, 0, 0, -1, 1021], [4, 0, -1, 1, 833], [0, 0, 1, -3, 777], [4, 0, -2, 1, 671],
  [2, 0, 0, -3, 607], [2, 0, 2, -1, 596], [2, -1, 1, -1, 491], [2, 0, -2, 1, -451],
  [0, 0, 3, -1, 439], [2, 0, 2, 1, 422], [2, 0, -3, -1, 421], [2, 1, -1, 1, -366],
  [2, 1, 0, 1, -351], [4, 0, 0, 1, 331], [2, -1, 1, 1, 315], [2, -2, 0, -1, 302],
  [0, 0, 1, 3, -283], [2, 1, 1, -1, -229], [1, 1, 0, -1, 223], [1, 1, 0, 1, 223],
  [0, 1, -2, -1, -220], [2, 1, -1, -1, -220], [1, 0, 1, 1, -185], [2, -1, -2, -1, 181],
  [0, 1, 2, 1, -177], [4, 0, -2, -1, 176], [4, -1, -1, -1, 166], [1, 0, 1, -1, -164],
  [4, 0, 1, -1, 132], [1, 0, -1, -1, -119], [4, -1, 0, -1, 115], [2, -2, 0, 1, 107],
];

// Row: [D, M, M', F, Σr coeff (0.001 km)]; rows with a zero coefficient are left out.
const MOON_R: readonly (readonly [number, number, number, number, number])[] = [
  [0, 0, 1, 0, -20905355], [2, 0, -1, 0, -3699111], [2, 0, 0, 0, -2955968], [0, 0, 2, 0, -569925],
  [0, 1, 0, 0, 48888], [0, 0, 0, 2, -3149], [2, 0, -2, 0, 246158], [2, -1, -1, 0, -152138],
  [2, 0, 1, 0, -170733], [2, -1, 0, 0, -204586], [0, 1, -1, 0, -129620], [1, 0, 0, 0, 108743],
  [0, 1, 1, 0, 104755], [2, 0, 0, -2, 10321], [0, 0, 1, -2, 79661], [4, 0, -1, 0, -34782],
  [0, 0, 3, 0, -23210], [4, 0, -2, 0, -21636], [2, 1, -1, 0, 24208], [2, 1, 0, 0, 30824],
  [1, 0, -1, 0, -8379], [1, 1, 0, 0, -16675], [2, -1, 1, 0, -12831], [2, 0, 2, 0, -10445],
  [4, 0, 0, 0, -11650], [2, 0, -3, 0, 14403], [0, 1, -2, 0, -7003], [2, -1, -2, 0, 10056],
  [1, 0, 1, 0, 6322], [2, -2, 0, 0, -9884], [0, 1, 2, 0, 5751], [2, -2, -1, 0, -4950],
  [2, 0, 1, -2, 4130], [4, -1, -1, 0, -3958], [3, 0, -1, 0, 3258], [2, 1, 1, 0, 2616],
  [4, -1, -2, 0, -1897], [0, 2, -1, 0, -2117], [2, 2, -1, 0, 2354], [4, 0, 1, 0, -1423],
  [0, 0, 4, 0, -1117], [4, -1, 0, 0, -1571], [1, 0, -2, 0, -1739], [0, 0, 2, -2, -4421],
  [0, 2, 1, 0, 1165], [2, 0, -1, -2, 8752],
];

/** Moon's geocentric latitude (degrees) and distance (km) at a JDE. */
export function preciseMoonLatitudeDistance(jde: number): { latitude: number; distanceKm: number } {
  const T = (jde - 2451545.0) / 36525;
  const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000;
  const A1 = 119.75 + 131.849 * T;
  const A3 = 313.45 + 481266.484 * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const eOf = (m: number) => (m === 0 ? 1 : Math.abs(m) === 1 ? E : E * E);

  let sb = 0;
  for (const [d, m, mp, f, c] of MOON_B) sb += c * eOf(m) * Math.sin((d * D + m * M + mp * Mp + f * F) * DEG);
  sb += -2235 * Math.sin(Lp * DEG) + 382 * Math.sin(A3 * DEG) + 175 * Math.sin((A1 - F) * DEG)
    + 175 * Math.sin((A1 + F) * DEG) + 127 * Math.sin((Lp - Mp) * DEG) - 115 * Math.sin((Lp + Mp) * DEG);

  let sr = 0;
  for (const [d, m, mp, f, c] of MOON_R) sr += c * eOf(m) * Math.cos((d * D + m * M + mp * Mp + f * F) * DEG);

  return { latitude: sb / 1e6, distanceKm: 385000.56 + sr / 1000 };
}

/** Earth–Sun distance (AU), from the same low-order solution used for aberration above. */
export function sunDistanceAu(jde: number): number {
  const T = (jde - 2451545.0) / 36525;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * DEG;
  const e = 0.016708634 - 0.000042037 * T;
  const C = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  return 1.000001018 * (1 - e * e) / (1 + e * Math.cos(M + C * DEG));
}
