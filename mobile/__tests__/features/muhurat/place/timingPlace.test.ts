import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getTimingPlaceState, loadTimingPlace, noteAutoLocation, placeKey, placeLabel, placeParams, POPULAR_PLACES,
  RECENT_LIMIT, resetTimingPlaceForTests, setTimingPlace, TIMING_PLACE_KEY, type TimingPlace,
} from '@/features/muhurat/place/timingPlace';

const la: TimingPlace = { name: 'Los Angeles', detail: 'California, United States', latitude: 34.0522, longitude: -118.2437, timeZone: 'America/Los_Angeles' };

beforeEach(async () => {
  resetTimingPlaceForTests();
  await AsyncStorage.clear();
});

describe('timingPlace', () => {
  it('starts as "where I am" with nothing stored', async () => {
    await loadTimingPlace();
    expect(getTimingPlaceState()).toEqual(expect.objectContaining({ place: null, recent: [], isLoaded: true }));
  });

  it('remembers a chosen city across app starts, newest first in Recent', async () => {
    await setTimingPlace(la);
    await setTimingPlace(POPULAR_PLACES[2]);
    await setTimingPlace(la);
    resetTimingPlaceForTests();
    await loadTimingPlace();
    const { place, recent } = getTimingPlaceState();
    expect(place).toEqual(la);
    expect(recent.map((p) => p.name)).toEqual(['Los Angeles', 'London']);
  });

  it('keeps Recent short and keeps it when going back to "where I am"', async () => {
    for (const p of POPULAR_PLACES) await setTimingPlace(p);
    await setTimingPlace(null);
    const { place, recent } = getTimingPlaceState();
    expect(place).toBeNull();
    expect(recent).toHaveLength(RECENT_LIMIT);
    expect(recent[0].name).toBe('Toronto');
  });

  it('ignores a damaged stored copy', async () => {
    await AsyncStorage.setItem(TIMING_PLACE_KEY, '{"place":{"name":1}}');
    await loadTimingPlace();
    expect(getTimingPlaceState().place).toBeNull();
  });

  it('labels and keys a place, and sends its coordinates and zone', () => {
    expect(placeLabel(la)).toBe('Los Angeles, California');
    expect(placeLabel(POPULAR_PLACES.find((p) => p.name === 'Singapore')!)).toBe('Singapore');
    expect(placeKey(la)).toBe('34.05,-118.24');
    expect(placeKey(null)).toBe('auto');
    expect(placeParams(la)).toEqual({ lat: '34.0522', lng: '-118.2437', timeZone: 'America/Los_Angeles', label: 'Los Angeles, California' });
    expect(placeParams(null)).toEqual({});
  });

  it('lists popular cities alphabetically', () => {
    const names = POPULAR_PLACES.map((p) => p.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('notes where "where I am" turned out to be, but not a chosen city\'s answer', () => {
    noteAutoLocation({ label: 'Mumbai, Maharashtra', timeZone: 'Asia/Kolkata', source: 'ip' });
    noteAutoLocation({ label: 'Los Angeles, California', timeZone: 'America/Los_Angeles', source: 'client' });
    expect(getTimingPlaceState().auto?.label).toBe('Mumbai, Maharashtra');
  });
});
