export interface PlaceSuggestion {
  id: string;
  label: string;
}

type NominatimResult = {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state?: string;
    country?: string;
  };
};

function getPlaceLabel(result: NominatimResult): string {
  const locality =
    result.address?.city ??
    result.address?.town ??
    result.address?.village ??
    result.address?.county;

  const parts = [locality, result.address?.state, result.address?.country].filter(Boolean);
  return parts.length ? parts.join(', ') : result.display_name;
}

export async function searchBirthPlaces(query: string): Promise<PlaceSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url =
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}` +
    '&format=jsonv2&addressdetails=1&limit=5&accept-language=en';

  const res = await fetch(url, { headers: { 'User-Agent': 'aksha-app/1.0' } });
  const data: NominatimResult[] = await res.json();

  return data.map((item) => ({
    id: String(item.place_id),
    label: getPlaceLabel(item),
  }));
}

export interface PlaceResult {
  id: string;
  /** The town or city, e.g. "Los Angeles". */
  name: string;
  /** Where it is, e.g. "California, United States". */
  detail: string;
  latitude: number;
  longitude: number;
}

/** Cities and towns matching a search, with their coordinates (for Sacred Timing's place picker). */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url =
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}` +
    '&format=jsonv2&addressdetails=1&limit=6&accept-language=en&featureType=settlement';

  const res = await fetch(url, { headers: { 'User-Agent': 'aksha-app/1.0' }, signal });
  if (!res.ok) throw new Error(`place search ${res.status}`);
  const data: NominatimResult[] = await res.json();

  const seen = new Set<string>();
  const results: PlaceResult[] = [];
  for (const item of data) {
    const latitude = parseFloat(item.lat);
    const longitude = parseFloat(item.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
    const name =
      item.address?.city ?? item.address?.town ?? item.address?.village ?? item.address?.county ?? item.display_name.split(',')[0];
    const detail = [item.address?.state, item.address?.country].filter(Boolean).join(', ');
    const key = `${name}|${detail}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ id: String(item.place_id), name, detail, latitude, longitude });
  }
  return results;
}

export async function geocode(place: string): Promise<{ lat: number; lng: number }> {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(place)}&format=json&limit=1`;
  const res = await fetch(url, { headers: { 'User-Agent': 'aksha-app/1.0' } });
  const data: { lat: string; lon: string }[] = await res.json();
  if (!data.length) throw new Error(`Could not geocode: ${place}`);
  return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
}
