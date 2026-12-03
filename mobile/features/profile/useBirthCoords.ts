import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { geocode } from '@core/vedic/geocode';

type Coords = { lat: number; lng: number };

const STORAGE_PREFIX = 'birth-coords:v1:';
const memory = new Map<string, Coords>();

async function lookupCoords(place: string): Promise<Coords> {
  const key = place.trim().toLowerCase();
  const inMemory = memory.get(key);
  if (inMemory) return inMemory;

  try {
    const raw = await AsyncStorage.getItem(STORAGE_PREFIX + key);
    if (raw) {
      const stored = JSON.parse(raw) as Coords;
      memory.set(key, stored);
      return stored;
    }
  } catch {
    // Cache miss or unreadable entry: fall through to geocoding.
  }

  const coords = await geocode(place);
  memory.set(key, coords);
  AsyncStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(coords)).catch(() => {});
  return coords;
}

/** Coordinates of a birthplace, or null until found (or if it can't be geocoded). */
export function useBirthCoords(birthPlace: string | null | undefined): Coords | null {
  const place = birthPlace?.trim() ?? '';
  const [coords, setCoords] = useState<Coords | null>(() => memory.get(place.toLowerCase()) ?? null);

  useEffect(() => {
    if (!place) {
      setCoords(null);
      return;
    }
    let cancelled = false;
    lookupCoords(place)
      .then((found) => { if (!cancelled) setCoords(found); })
      .catch(() => { if (!cancelled) setCoords(null); });
    return () => { cancelled = true; };
  }, [place]);

  return coords;
}
