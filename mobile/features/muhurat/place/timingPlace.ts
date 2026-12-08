// Sacred Timing › the place timings are worked out for. null = where the person is (the server
// finds the city from the connection, as before). A chosen city is remembered on the phone until
// changed, with a few recent ones. Shared by the Calendar, the day view and the Muhurat finder.
import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TimingPlace {
  /** The town or city, e.g. "Los Angeles". */
  name: string;
  /** Where it is, e.g. "California, United States"; may be empty. */
  detail: string;
  latitude: number;
  longitude: number;
  /** IANA zone of the place, e.g. "America/Los_Angeles". */
  timeZone: string;
}

/** What the server said "where you are" was, shown on the chip when no city is chosen. */
export interface AutoLocation {
  label: string | null;
  timeZone: string;
  source: 'ip' | 'default' | 'client';
}

export const TIMING_PLACE_KEY = '@mihira/timing-place:v1';
export const RECENT_LIMIT = 4;
/** Sunrise-based rules aren't worked out nearer the poles (the server's limit too). */
export const MAX_ABS_LATITUDE = 60;

/** Quick picks, alphabetical: no city or country comes first. */
export const POPULAR_PLACES: TimingPlace[] = [
  { name: 'Bengaluru', detail: 'Karnataka, India', latitude: 12.9716, longitude: 77.5946, timeZone: 'Asia/Kolkata' },
  { name: 'Dubai', detail: 'United Arab Emirates', latitude: 25.2048, longitude: 55.2708, timeZone: 'Asia/Dubai' },
  { name: 'London', detail: 'England, United Kingdom', latitude: 51.5072, longitude: -0.1276, timeZone: 'Europe/London' },
  { name: 'Mumbai', detail: 'Maharashtra, India', latitude: 19.076, longitude: 72.8777, timeZone: 'Asia/Kolkata' },
  { name: 'New York', detail: 'New York, United States', latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York' },
  { name: 'Singapore', detail: 'Singapore', latitude: 1.3521, longitude: 103.8198, timeZone: 'Asia/Singapore' },
  { name: 'Sydney', detail: 'New South Wales, Australia', latitude: -33.8688, longitude: 151.2093, timeZone: 'Australia/Sydney' },
  { name: 'Toronto', detail: 'Ontario, Canada', latitude: 43.6532, longitude: -79.3832, timeZone: 'America/Toronto' },
];

/** "Los Angeles, California": the city and the first part of where it is. */
export function placeLabel(place: TimingPlace): string {
  const region = place.detail.split(',')[0]?.trim();
  return region && region !== place.name ? `${place.name}, ${region}` : place.name;
}

/** Same city (to the nearest ~1 km). */
export function samePlace(a: TimingPlace | null, b: TimingPlace | null): boolean {
  if (!a || !b) return a === b;
  return Math.abs(a.latitude - b.latitude) < 0.01 && Math.abs(a.longitude - b.longitude) < 0.01;
}

/** A short key for caches: "auto", or the place's coordinates. */
export function placeKey(place: TimingPlace | null): string {
  return place ? `${place.latitude.toFixed(2)},${place.longitude.toFixed(2)}` : 'auto';
}

/** Query parameters that ask the server to work out timings for the place (none for "where I am"). */
export function placeParams(place: TimingPlace | null): Record<string, string> {
  if (!place) return {};
  return {
    lat: String(place.latitude),
    lng: String(place.longitude),
    timeZone: place.timeZone,
    label: placeLabel(place),
  };
}

export function isSupportedLatitude(latitude: number): boolean {
  return Math.abs(latitude) <= MAX_ABS_LATITUDE;
}

/** "Pacific Time", or the zone's own name if the phone can't say. */
export function timeZoneName(timeZone: string): string {
  for (const style of ['longGeneric', 'long'] as const) {
    try {
      const part = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: style })
        .formatToParts(new Date())
        .find((p) => p.type === 'timeZoneName')?.value;
      if (part && !/^GMT[+-]/.test(part)) return part;
    } catch {
      // try the next style
    }
  }
  return timeZone.split('/').pop()?.replace(/_/g, ' ') ?? timeZone;
}

/** "PST", "IST", or "GMT-8" where the phone has no abbreviation. */
export function timeZoneAbbreviation(timeZone: string, at: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' })
      .formatToParts(at)
      .find((p) => p.type === 'timeZoneName')?.value ?? '';
  } catch {
    return '';
  }
}

/** "12:30 PM": the time now in the place. */
export function clockNowIn(timeZone: string, now: Date = new Date()): string {
  try {
    return now.toLocaleTimeString('en-US', { timeZone, hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function deviceTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

// --- The shared store -------------------------------------------------------------------------

interface StoredPlaces {
  place: TimingPlace | null;
  recent: TimingPlace[];
}

export interface TimingPlaceState extends StoredPlaces {
  isLoaded: boolean;
  auto: AutoLocation | null;
}

let state: TimingPlaceState = { place: null, recent: [], isLoaded: false, auto: null };
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: TimingPlaceState) {
  state = next;
  for (const listener of listeners) listener();
}

function isPlace(v: unknown): v is TimingPlace {
  const p = v as TimingPlace | null;
  return !!p && typeof p.name === 'string' && typeof p.latitude === 'number' && typeof p.longitude === 'number' && typeof p.timeZone === 'string';
}

export function loadTimingPlace(): Promise<void> {
  if (state.isLoaded) return Promise.resolve();
  if (!loading) {
    loading = (async () => {
      let stored: StoredPlaces = { place: null, recent: [] };
      try {
        const raw = await AsyncStorage.getItem(TIMING_PLACE_KEY);
        const parsed = raw ? (JSON.parse(raw) as Partial<StoredPlaces>) : {};
        stored = {
          place: isPlace(parsed.place) ? parsed.place : null,
          recent: Array.isArray(parsed.recent) ? parsed.recent.filter(isPlace).slice(0, RECENT_LIMIT) : [],
        };
      } catch {
        // a bad or missing copy means "where I am"
      }
      // A choice made while loading wins over the stored one.
      if (!state.isLoaded) emit({ ...state, ...stored, isLoaded: true });
    })();
  }
  return loading;
}

async function persist() {
  try {
    await AsyncStorage.setItem(TIMING_PLACE_KEY, JSON.stringify({ place: state.place, recent: state.recent }));
  } catch {
    // the choice still holds until the app closes
  }
}

/** Work out timings for this city (null: where the person is). A chosen city goes to the top of Recent. */
export async function setTimingPlace(place: TimingPlace | null): Promise<void> {
  const recent = place ? [place, ...state.recent.filter((p) => !samePlace(p, place))].slice(0, RECENT_LIMIT) : state.recent;
  emit({ ...state, place, recent, isLoaded: true });
  await persist();
}

/** The Calendar and Muhurat answers say where "where I am" turned out to be. */
export function noteAutoLocation(auto: AutoLocation | null | undefined) {
  if (!auto || auto.source === 'client') return;
  if (state.auto && state.auto.label === auto.label && state.auto.timeZone === auto.timeZone && state.auto.source === auto.source) return;
  emit({ ...state, auto });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getTimingPlaceState(): TimingPlaceState {
  return state;
}

export function useTimingPlace(): TimingPlaceState {
  const current = useSyncExternalStore(subscribe, getTimingPlaceState, getTimingPlaceState);
  if (!current.isLoaded) void loadTimingPlace();
  return current;
}

/** Tests: forget everything, as on a fresh app start. */
export function resetTimingPlaceForTests() {
  state = { place: null, recent: [], isLoaded: false, auto: null };
  loading = null;
  listeners.clear();
}
