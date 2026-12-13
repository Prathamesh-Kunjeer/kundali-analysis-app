// ============================================================
//  RESILIENT LOCATION SERVICE TEST SUITE
// ============================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  searchVerifiedCities,
  searchRemoteCities,
  resolveTimezoneForCoords,
  validateManualLocation,
  estimateTimezoneFromLongitude,
  clearLocationCaches,
  LocationServiceError,
} from '../src/services/locationService';

test('searchVerifiedCities works offline and ranks exact/prefix matches first', () => {
  const results = searchVerifiedCities('Pune');
  assert.ok(results.length > 0);
  assert.equal(results[0].cityName, 'Pune');
  assert.equal(results[0].source, 'verified');
  assert.equal(results[0].timezone, 5.5);

  // Short queries (<2 chars) return empty
  assert.deepEqual(searchVerifiedCities('P'), []);
});

test('searchRemoteCities omits forbidden User-Agent header, deduplicates, and caches repeated queries', async () => {
  clearLocationCaches();
  let callCount = 0;
  let capturedHeaders: HeadersInit | undefined;

  const mockFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    callCount++;
    capturedHeaders = init?.headers;
    return new Response(
      JSON.stringify([
        {
          place_id: 101,
          display_name: 'Ujjain, Madhya Pradesh, India',
          lat: '23.1765',
          lon: '75.7885',
          address: { city: 'Ujjain', state: 'Madhya Pradesh', country: 'India' },
        },
        {
          place_id: 102,
          display_name: 'Ujjain, Madhya Pradesh, India',
          lat: '23.1765',
          lon: '75.7885',
          address: { city: 'Ujjain', state: 'Madhya Pradesh', country: 'India' },
        },
      ]),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as unknown as typeof fetch;

  const first = await searchRemoteCities('Ujjain', { fetchImpl: mockFetch });
  const second = await searchRemoteCities('ujjain', { fetchImpl: mockFetch });

  assert.equal(callCount, 1, 'Expected cached response on second call');
  assert.equal(first.length, 1, 'Expected duplicate city labels to be deduplicated');
  assert.equal(second.length, 1);
  assert.equal(first[0].cityName, 'Ujjain');
  assert.equal((capturedHeaders as Record<string, string>)['User-Agent'], undefined);
});

test('searchRemoteCities surfaces typed errors for 429 rate limits, timeouts, and caller aborts', async () => {
  clearLocationCaches();

  // 1. HTTP 429 rate limit
  const rateLimitFetch = (async () => new Response('Too Many Requests', { status: 429 })) as unknown as typeof fetch;
  await assert.rejects(
    () => searchRemoteCities('RateLimitedTown', { fetchImpl: rateLimitFetch }),
    (err: unknown) => err instanceof LocationServiceError && err.code === 'rate_limited' && err.status === 429
  );

  // 2. Timeout triggers LocationServiceError('timeout')
  const slowFetch = ((_url: string | URL | Request, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        const abortErr = new Error('Aborted');
        abortErr.name = 'AbortError';
        reject(abortErr);
      });
    })) as unknown as typeof fetch;

  await assert.rejects(
    () => searchRemoteCities('SlowTown', { fetchImpl: slowFetch, timeoutMs: 25 }),
    (err: unknown) => err instanceof LocationServiceError && err.code === 'timeout'
  );

  // 3. Caller abort triggers LocationServiceError('aborted')
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(
    () => searchRemoteCities('CancelledTown', { fetchImpl: slowFetch, signal: ac.signal }),
    (err: unknown) => err instanceof LocationServiceError && err.code === 'aborted'
  );
});

test('resolveTimezoneForCoords caches valid responses and falls back cleanly on network failure', async () => {
  clearLocationCaches();

  let tzCalls = 0;
  const okFetch = (async () => {
    tzCalls++;
    return new Response(
      JSON.stringify({ timezone: 'Asia/Kolkata', utc_offset_seconds: 19800 }),
      { status: 200 }
    );
  }) as unknown as typeof fetch;

  const r1 = await resolveTimezoneForCoords(23.1765, 75.7885, { fetchImpl: okFetch });
  const r2 = await resolveTimezoneForCoords(23.1765, 75.7885, { fetchImpl: okFetch });
  assert.equal(tzCalls, 1);
  assert.equal(r1.tzName, 'Asia/Kolkata');
  assert.equal(r1.utcOffset, 5.5);
  assert.equal(r1.isFallback, false);
  assert.equal(r2.isFallback, false);

  // Network failure falls back to longitude estimate without throwing
  const failFetch = (async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
  const fallback = await resolveTimezoneForCoords(51.5074, -0.1278, { fetchImpl: failFetch });
  assert.equal(fallback.isFallback, true);
  assert.equal(fallback.utcOffset, 0);
  assert.equal(estimateTimezoneFromLongitude(75.7885), 5);
});

test('validateManualLocation validates bounds and returns clean manual ResolvedLocation', () => {
  const valid = validateManualLocation({
    cityName: ' Ujjain ',
    latitude: '23.1765',
    longitude: '75.7885',
    timezone: '5.5',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.location.cityName, 'Ujjain');
    assert.equal(valid.location.latitude, 23.1765);
    assert.equal(valid.location.longitude, 75.7885);
    assert.equal(valid.location.timezone, 5.5);
    assert.equal(valid.location.source, 'manual');
  }

  assert.equal(validateManualLocation({ cityName: '', latitude: 23, longitude: 75, timezone: 5.5 }).ok, false);
  assert.equal(validateManualLocation({ cityName: 'Bad', latitude: 95, longitude: 75, timezone: 5.5 }).ok, false);
  assert.equal(validateManualLocation({ cityName: 'Bad', latitude: 23, longitude: -185, timezone: 5.5 }).ok, false);
  assert.equal(validateManualLocation({ cityName: 'Bad', latitude: 23, longitude: 75, timezone: 16 }).ok, false);
});
