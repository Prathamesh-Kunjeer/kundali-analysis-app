// ============================================================
//  AUTOMATED DATA CONSISTENCY & RE-MEDIATION TEST SUITE
// ============================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateProfileLocation,
  auditAndRemediateProfile,
  validateBirthData,
  validateDisplayedChartData,
} from '../src/utils/locationValidator';
import { getTranslation } from '../src/translations';
import { calculateKundali } from '../src/core/calculator';
import type { BirthData } from '../src/core/models';
import type { Profile } from '../src/utils/profiles';

test('location validation passes for major reference cities', () => {
  const testCities: { name: string; lat: number; lon: number; tz: number }[] = [
    { name: 'Pune', lat: 18.5204, lon: 73.8567, tz: 5.5 },
    { name: 'New Delhi', lat: 28.6139, lon: 77.2090, tz: 5.5 },
    { name: 'Mumbai', lat: 19.0760, lon: 72.8777, tz: 5.5 },
    { name: 'Bengaluru (Bangalore)', lat: 12.9716, lon: 77.5946, tz: 5.5 },
  ];

  for (const c of testCities) {
    const birth: BirthData = {
      name: 'Test Person',
      gender: 'male',
      dob: '1995-05-20',
      tob: '14:30',
      cityName: c.name,
      country: 'India',
      latitude: c.lat,
      longitude: c.lon,
      timezone: c.tz,
    };
    const res = validateProfileLocation(birth);
    assert.equal(res.isValid, true, `Expected ${c.name} to be valid location`);
    assert.equal(res.isMismatch, false, `Expected ${c.name} not to be flagged as mismatch`);
  }
});

test('detects and auto-remediates city/coordinate mismatch (New Delhi with Pune coords)', () => {
  const mismatchedBirth: BirthData = {
    name: 'Mismatched Profile',
    gender: 'male',
    dob: '1990-01-01',
    tob: '10:00',
    cityName: 'New Delhi',
    country: 'India',
    latitude: 18.56,
    longitude: 73.81,
    timezone: 5.5,
  };

  const mismatchRes = validateProfileLocation(mismatchedBirth);
  assert.equal(mismatchRes.isMismatch, true);
  assert.equal(mismatchRes.canAutoRemediate, true);
  assert.equal(mismatchRes.expectedCity?.name, 'New Delhi');
  assert.equal(mismatchRes.detectedCityFromCoords?.name, 'Pune');

  const staleProfile: Profile = {
    id: 'stale-1',
    name: 'Rahul Delhi',
    birth: mismatchedBirth,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const remediation = auditAndRemediateProfile(staleProfile);
  assert.equal(remediation.wasRemediated, true);
  assert.equal(remediation.profile.birth.latitude, 28.6139);
  assert.equal(remediation.profile.birth.longitude, 77.2090);
  assert.equal(remediation.profile.birth.state, 'Delhi');

  const chart = calculateKundali(remediation.profile.birth);
  const chartVal = validateDisplayedChartData(chart);
  assert.equal(chartVal.isValid, true, chartVal.discrepancies.join(', '));
  assert.equal(chart.lagnaSign, chart.ascendant.sign);
  assert.equal(chart.moonSign, chart.planets.Moon.sign);
  assert.equal(chart.sunSign, chart.planets.Sun.sign);
  assert.equal(chart.janmaNakshatra.name, chart.planets.Moon.nakshatra.name);
  assert.equal(chart.janmaNakshatraPada, chart.planets.Moon.nakshatraPosition.pada);
  assert.equal(chart.birthData.dob, '1990-01-01');
  assert.equal(chart.birthData.tob, '10:00');
});

test('translation keys resolve cleanly and humanize missing keys', () => {
  assert.equal(getTranslation('en', 'common.mindComfort'), 'Mind, emotions & inner peace');
  assert.equal(getTranslation('mr', 'common.mindComfort'), 'मन, भावना व आंतरिक शांती');
  assert.equal(getTranslation('en', 'common.vitalitySoul'), 'Vitality, soul & self-expression');
  assert.equal(getTranslation('mr', 'common.vitalitySoul'), 'आत्मविश्वास, प्राणशक्ती व आत्मिक तेज');

  const fallback = getTranslation('en', 'common.untranslatedSpecialFeature');
  assert.equal(fallback, 'Untranslated Special Feature');
  assert.ok(!fallback.includes('common.'));
});

test('validateBirthData accepts valid birth form fields', () => {
  const res = validateBirthData({
    name: 'Test',
    dob: '1998-07-15',
    tob: '09:45',
    latitude: 28.6139,
    longitude: 77.2090,
    timezone: 5.5,
  });
  assert.equal(res.isValid, true);
  assert.deepEqual(res.errors, []);
});
