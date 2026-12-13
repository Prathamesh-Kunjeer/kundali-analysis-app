// ============================================================
//  EPHEMERIS, TIMEZONE, DASHA & STORAGE ACCURACY TEST SUITE
// ============================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateJulianDay, calculateLahiriAyanamsha, computeRawPositions } from '../src/core/astronomy';
import { calculateKundali, calculateCurrentSky, validateBirthInput } from '../src/core/calculator';
import { calculateVimshottariDasha } from '../src/core/dasha';
import { getLiveTransitChart } from '../src/core/transitDeepDive';
import { VIMSHOTTARI_YEARS } from '../src/core/constants';
import {
  loadProfiles,
  saveProfiles,
  createProfile,
  getLastProfileId,
  setLastProfileId,
  clearLastProfileId,
} from '../src/utils/profiles';
import type { BirthData } from '../src/core/models';

const DELHI_BIRTH: BirthData = {
  name: 'Reference Native',
  gender: 'male',
  dob: '1990-01-01',
  tob: '10:00',
  latitude: 28.6139,
  longitude: 77.2090,
  timezone: 5.5,
  tzName: 'Asia/Kolkata',
  cityName: 'New Delhi',
  state: 'Delhi',
  country: 'India',
};

// ─── 1. Julian Day & Ephemeris Baseline ───────────────────────────────────────

test('calculateJulianDay matches J2000.0 and handles negative/overflow UTC hours across midnight', () => {
  // J2000.0 = 2000-01-01 12:00 UTC = JD 2451545.0
  assert.equal(calculateJulianDay(2000, 1, 1, 12, 0, 0), 2451545.0);

  // Same instant in IST (UTC+5.5) = 2000-01-01 17:30 IST
  assert.equal(calculateJulianDay(2000, 1, 1, 17, 30, 5.5), 2451545.0);

  // Midnight boundary: 2000-01-01 01:00 IST == 1999-12-31 19:30 UTC
  const jdIst = calculateJulianDay(2000, 1, 1, 1, 0, 5.5);
  const jdUtc = calculateJulianDay(1999, 12, 31, 19, 30, 0);
  assert.ok(Math.abs(jdIst - jdUtc) < 1e-9);

  // Lahiri Ayanamsha at J2000.0 is ~23.857°
  const ayan = calculateLahiriAyanamsha(2451545.0);
  assert.ok(Math.abs(ayan - 23.85709167) < 1e-6);
});

test('historical benchmark chart (Indira Gandhi) produces expected Lagna, Moon, and Nakshatra', () => {
  const indira: BirthData = {
    name: 'Indira Gandhi',
    gender: 'female',
    dob: '1917-11-19',
    tob: '23:11',
    latitude: 25.4358,
    longitude: 81.8463,
    timezone: 5.5,
    cityName: 'Allahabad',
    country: 'India',
  };
  const chart = calculateKundali(indira);
  assert.equal(chart.lagnaSign, 'Cancer');
  assert.equal(chart.moonSign, 'Capricorn');
  assert.equal(chart.sunSign, 'Scorpio');
  assert.equal(chart.janmaNakshatra.name, 'Uttara Ashadha');
  assert.equal(chart.janmaNakshatraPada, 3);
  assert.equal(chart.panchang.vaar.name, 'Monday');
});

// ─── 2. Timezone Accuracy: Local Vaar & Live Transits ─────────────────────────

test('Panchang Vaar uses local date rather than UTC date across midnight boundaries', () => {
  // 2026-06-16 is a Tuesday. At 01:00 IST (UTC+5.5), UTC is Monday 19:30.
  const tuesdayEarlyIst = calculateKundali({
    ...DELHI_BIRTH,
    dob: '2026-06-16',
    tob: '01:00',
    timezone: 5.5,
  });
  assert.equal(tuesdayEarlyIst.panchang.vaar.name, 'Tuesday');

  // 2026-06-15 is a Monday. At 23:00 PST (UTC-8), UTC is Tuesday 07:00.
  const mondayLatePst = calculateKundali({
    ...DELHI_BIRTH,
    dob: '2026-06-15',
    tob: '23:00',
    latitude: 34.0522,
    longitude: -118.2437,
    timezone: -8,
    cityName: 'Los Angeles',
    country: 'USA',
  });
  assert.equal(mondayLatePst.panchang.vaar.name, 'Monday');
});

test('getLiveTransitChart and calculateCurrentSky compute identical sidereal longitudes for the same UTC instant across all birth timezones', () => {
  const instant = new Date('2026-06-15T10:30:00.000Z');

  const delhiNatal = calculateKundali(DELHI_BIRTH);
  const nyNatal = calculateKundali({
    ...DELHI_BIRTH,
    latitude: 40.7128,
    longitude: -74.006,
    timezone: -4,
    cityName: 'New York',
    country: 'USA',
  });
  const tokyoNatal = calculateKundali({
    ...DELHI_BIRTH,
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 9,
    cityName: 'Tokyo',
    country: 'Japan',
  });

  const transitDelhi = getLiveTransitChart(delhiNatal, instant);
  const transitNy = getLiveTransitChart(nyNatal, instant);
  const transitTokyo = getLiveTransitChart(tokyoNatal, instant);
  const currentSky = calculateCurrentSky(28.6139, 77.209, 5.5, delhiNatal, instant);

  // Reference raw positions directly from UTC
  const rawUtc = computeRawPositions(2026, 6, 15, 10, 30, 28.6139, 77.209, 0);

  for (const planet of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const) {
    const refLon = rawUtc.positions[planet].siderealLon;
    assert.ok(Math.abs(transitDelhi.planets[planet].longitude - refLon) < 1e-6, `Delhi transit mismatch for ${planet}`);
    assert.ok(Math.abs(transitNy.planets[planet].longitude - refLon) < 1e-6, `NY transit mismatch for ${planet}`);
    assert.ok(Math.abs(transitTokyo.planets[planet].longitude - refLon) < 1e-6, `Tokyo transit mismatch for ${planet}`);
    assert.ok(Math.abs(currentSky.positions[planet].longitude - refLon) < 1e-6, `calculateCurrentSky mismatch for ${planet}`);
  }
});

// ─── 3. Vimshottari Dasha UTC & First-Mahadasha Balance Math ──────────────────

test('calculateKundali converts local birth time to exact UTC instant for Vimshottari Dasha start', () => {
  const chart = calculateKundali(DELHI_BIRTH);
  // 1990-01-01 10:00 IST (UTC+5.5) == 1990-01-01 04:30:00 UTC
  const expectedUtcMs = Date.UTC(1990, 0, 1, 4, 30, 0);
  assert.equal(chart.dasha.mahadashas[0].startDate.getTime(), expectedUtcMs);
});

test('Vimshottari first Mahadasha skips elapsed Antardashas, clamps birth-spanning Antardasha, and keeps Pratyantardashas inside bounds', () => {
  // Ashwini Nakshatra spans 0°..13.3333° (Ketu = 7 years).
  // Put Moon exactly 50% through Ashwini (6.6666667°):
  // Elapsed = 3.5 years, Remaining = 3.5 years.
  const moonLon = (360 / 27) * 0.5;
  const birthDate = new Date('2000-01-01T00:00:00.000Z');
  // Reference date 10 days after birth (inside the birth-spanning Antardasha!)
  const refDate = new Date('2000-01-11T00:00:00.000Z');

  const dasha = calculateVimshottariDasha(moonLon, birthDate, refDate);
  const firstMaha = dasha.mahadashas[0];

  assert.equal(firstMaha.planet, 'Ketu');
  assert.ok(Math.abs(firstMaha.durationYears - 3.5) < 1e-9);

  // Elapsed 3.5 years of 7y Ketu Maha:
  // Ketu-Ketu = 7*7/120 = 0.4083y (elapsed)
  // Ketu-Venus = 7*20/120 = 1.1667y (cum 1.575y, elapsed)
  // Ketu-Sun = 7*6/120 = 0.35y (cum 1.925y, elapsed)
  // Ketu-Moon = 7*10/120 = 0.5833y (cum 2.5083y, elapsed)
  // Ketu-Mars = 7*7/120 = 0.4083y (cum 2.9167y, elapsed)
  // Ketu-Rahu = 7*18/120 = 1.05y (cum 3.9667y -> spans birth at 3.5y!)
  // So remaining Antardashas must be: Rahu (clamped), Jupiter, Saturn, Mercury (4 periods)
  assert.deepEqual(
    firstMaha.antardasha.map(a => a.planet),
    ['Rahu', 'Jupiter', 'Saturn', 'Mercury']
  );

  // First remaining Antardasha starts at exact birthDate
  assert.equal(firstMaha.antardasha[0].startDate.getTime(), birthDate.getTime());
  // Last Antardasha ends at exact Mahadasha endDate
  const lastAntar = firstMaha.antardasha[firstMaha.antardasha.length - 1];
  assert.ok(Math.abs(lastAntar.endDate.getTime() - firstMaha.endDate.getTime()) < 1000);

  // Sum of Antardasha durations equals remaining Mahadasha balance (3.5y)
  const antarSum = firstMaha.antardasha.reduce((acc, a) => acc + a.durationYears, 0);
  assert.ok(Math.abs(antarSum - firstMaha.durationYears) < 1e-9);

  // Non-clamped Antardashas (Jupiter, Saturn, Mercury) retain full classical durations
  const jupAntar = firstMaha.antardasha.find(a => a.planet === 'Jupiter')!;
  const expectedJupYears = (VIMSHOTTARI_YEARS.Ketu * VIMSHOTTARI_YEARS.Jupiter) / 120;
  assert.ok(Math.abs(jupAntar.durationYears - expectedJupYears) < 1e-9);

  // Active Antardasha (Rahu) Pratyantardashas must never precede birthDate or overflow antarEnd
  const curAntar = dasha.currentAntardasha!;
  assert.equal(curAntar.planet, 'Rahu');
  assert.ok(curAntar.antardasha.length > 0);
  assert.equal(curAntar.antardasha[0].startDate.getTime(), birthDate.getTime());
  const lastPrat = curAntar.antardasha[curAntar.antardasha.length - 1];
  assert.ok(Math.abs(lastPrat.endDate.getTime() - curAntar.endDate.getTime()) < 1000);
  for (const prat of curAntar.antardasha) {
    assert.ok(prat.startDate.getTime() >= curAntar.startDate.getTime());
    assert.ok(prat.endDate.getTime() <= curAntar.endDate.getTime() + 1000);
  }
});

// ─── 4. Input Validation & Polar/Edge-Case Safety ─────────────────────────────

test('calculateKundali rejects malformed dates, invalid times, and out-of-range coordinates cleanly', () => {
  const invalidCases: Partial<BirthData>[] = [
    { dob: '2023-02-29' }, // non-leap year Feb 29
    { dob: '1990-13-01' }, // month 13
    { dob: 'bad-date' },
    { tob: '24:00' },
    { tob: '12:60' },
    { tob: 'noon' },
    { latitude: 95 },
    { latitude: Number.NaN },
    { longitude: -181 },
    { timezone: 15 },
    { timezone: Number.POSITIVE_INFINITY },
  ];

  for (const patch of invalidCases) {
    assert.throws(() => calculateKundali({ ...DELHI_BIRTH, ...patch }));
  }

  // Valid leap day works
  assert.doesNotThrow(() => validateBirthInput({ ...DELHI_BIRTH, dob: '2024-02-29' }));
});

test('calculateKundali handles extreme polar latitudes without NaN', () => {
  for (const lat of [89.5, -89.5, 66.5, 0]) {
    const chart = calculateKundali({ ...DELHI_BIRTH, latitude: lat, longitude: 0, timezone: 0 });
    assert.ok(Number.isFinite(chart.ascendant.longitude));
    assert.ok(Number.isFinite(chart.planets.Moon.longitude));
    assert.ok(chart.houses.length === 12);
  }
});

// ─── 5. Corrupted & Restricted localStorage Resilience ────────────────────────

function withMockLocalStorage(mock: Storage, fn: () => void) {
  const original = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    value: mock,
    configurable: true,
    writable: true,
  });
  try {
    fn();
  } finally {
    if (original === undefined) {
      delete (globalThis as unknown as Record<string, unknown>).localStorage;
    } else {
      Object.defineProperty(globalThis, 'localStorage', {
        value: original,
        configurable: true,
        writable: true,
      });
    }
  }
}

function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    get length() { return store.size; },
    clear() { store.clear(); },
    key(index: number) { return Array.from(store.keys())[index] ?? null; },
    getItem(key: string) { return store.has(key) ? store.get(key)! : null; },
    setItem(key: string, value: string) { store.set(key, String(value)); },
    removeItem(key: string) { store.delete(key); },
  };
}

test('profiles storage recovers gracefully from corrupted JSON, non-array payloads, and partial objects', () => {
  // 1. Invalid JSON string
  withMockLocalStorage(createMemoryStorage({ jv_profiles: '{broken json' }), () => {
    assert.deepEqual(loadProfiles(), []);
  });

  // 2. Valid JSON object instead of array
  withMockLocalStorage(createMemoryStorage({ jv_profiles: '{"not":"an-array"}' }), () => {
    assert.deepEqual(loadProfiles(), []);
  });

  // 3. Mixed valid and corrupted entries — keeps valid, strips corrupted
  const mixedPayload = JSON.stringify([
    null,
    { id: 'bad-1', name: 'Missing Birth' },
    { id: 'bad-2', name: 'Bad Lat', birth: { dob: '1990-01-01', tob: '10:00', latitude: 'nan', longitude: 77, timezone: 5.5 } },
    { id: 'good-1', name: 'Valid User', birth: DELHI_BIRTH, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
  ]);
  withMockLocalStorage(createMemoryStorage({ jv_profiles: mixedPayload }), () => {
    const loaded = loadProfiles();
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].id, 'good-1');
  });
});

test('profiles storage does not throw when localStorage throws SecurityError or QuotaExceededError', () => {
  const throwingStorage: Storage = {
    length: 0,
    clear() { throw new Error('SecurityError'); },
    key() { throw new Error('SecurityError'); },
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceededError'); },
    removeItem() { throw new Error('SecurityError'); },
  };

  withMockLocalStorage(throwingStorage, () => {
    assert.deepEqual(loadProfiles(), []);
    assert.equal(getLastProfileId(), null);
    assert.doesNotThrow(() => saveProfiles([]));
    assert.doesNotThrow(() => setLastProfileId('p1'));
    assert.doesNotThrow(() => clearLastProfileId());
    assert.doesNotThrow(() => createProfile('Test', DELHI_BIRTH));
  });
});
