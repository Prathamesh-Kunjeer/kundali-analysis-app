// ============================================================
//  RESILIENT LOCATION SERVICE
//  Offline verified city search, abortable + timed-out Nominatim
//  geocoding & Open-Meteo timezone lookup, rate-limit handling,
//  in-memory caching, and manual coordinate validation.
// ============================================================

import { CITIES } from '../data/cities';

export interface CitySuggestion {
  id: string;
  source: 'verified' | 'osm';
  cityName: string;
  state: string;
  country: string;
  label: string;
  latitude: number;
  longitude: number;
  timezone?: number;
  tzName?: string;
}

export interface ResolvedLocation {
  cityName: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: number;   // UTC numeric offset e.g. 5.5
  tzName: string;     // IANA e.g. "Asia/Kolkata"
  source?: 'verified' | 'osm' | 'manual';
}

export type LocationErrorCode = 'rate_limited' | 'timeout' | 'offline' | 'http_error' | 'aborted';

export class LocationServiceError extends Error {
  readonly code: LocationErrorCode;
  readonly status?: number;

  constructor(code: LocationErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'LocationServiceError';
    this.code = code;
    this.status = status;
  }
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}

export interface RequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 8000;
const MAX_CACHE_ENTRIES = 60;

const searchCache = new Map<string, CitySuggestion[]>();
const timezoneCache = new Map<string, { tzName: string; utcOffset: number }>();

function setBoundedCache<V>(cache: Map<string, V>, key: string, value: V): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

export function clearLocationCaches(): void {
  searchCache.clear();
  timezoneCache.clear();
}

export function isNavigatorOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function generateClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `loc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Estimates a UTC offset (in 0.5-hour increments) from longitude when offline
 * or when the timezone API is unreachable.
 */
export function estimateTimezoneFromLongitude(longitude: number): number {
  const raw = Math.round((longitude / 15) * 2) / 2;
  const clamped = Math.max(-12, Math.min(14, raw));
  return clamped === 0 ? 0 : clamped;
}

/**
 * Instant, 100% offline city search against the bundled verified CITIES catalog.
 * Prioritizes exact and prefix city name matches before general substring matches.
 */
export function searchVerifiedCities(query: string, limit = 6): CitySuggestion[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  const exact: CitySuggestion[] = [];
  const prefix: CitySuggestion[] = [];
  const partial: CitySuggestion[] = [];

  for (const c of CITIES) {
    const nameLower = c.name.toLowerCase();
    const stateLower = c.state?.toLowerCase() ?? '';
    const countryLower = c.country.toLowerCase();

    const matches =
      nameLower.includes(q) ||
      stateLower.includes(q) ||
      countryLower.includes(q);
    if (!matches) continue;

    const suggestion: CitySuggestion = {
      id: `verified-${c.name}-${c.country}`,
      source: 'verified',
      cityName: c.name,
      state: c.state || '',
      country: c.country,
      label: [c.name, c.state, c.country].filter(Boolean).join(', '),
      latitude: c.latitude,
      longitude: c.longitude,
      timezone: c.timezone,
      tzName: c.timezone === 5.5 && c.country === 'India' ? 'Asia/Kolkata' : '',
    };

    if (nameLower === q) exact.push(suggestion);
    else if (nameLower.startsWith(q)) prefix.push(suggestion);
    else partial.push(suggestion);
  }

  return [...exact, ...prefix, ...partial].slice(0, limit);
}

function formatNominatimCity(r: NominatimResult): {
  cityName: string;
  state: string;
  country: string;
  label: string;
} {
  const a = r.address ?? {};
  const fallbackName = (r.display_name || '').split(',')[0].trim();
  const cityName = a.city ?? a.town ?? a.village ?? a.municipality ?? fallbackName;
  const state = a.state ?? a.county ?? '';
  const country = a.country ?? '';
  const label = [cityName, state, country].filter(Boolean).join(', ') || r.display_name;
  return { cityName, state, country, label };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  options?: RequestOptions
): Promise<Response> {
  const fetchFn = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const callerSignal = options?.signal;

  if (callerSignal?.aborted) {
    throw new LocationServiceError('aborted', 'Request was cancelled.');
  }

  const controller = new AbortController();
  let timedOut = false;

  const onCallerAbort = () => controller.abort();
  callerSignal?.addEventListener('abort', onCallerAbort, { once: true });

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetchFn(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (timedOut) {
      throw new LocationServiceError('timeout', 'Location service request timed out.');
    }
    if (callerSignal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
      throw new LocationServiceError('aborted', 'Request was cancelled.');
    }
    throw new LocationServiceError('offline', 'Unable to reach location service.');
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
}

/**
 * Searches OpenStreetMap Nominatim with abort/timeout/429 handling and in-memory caching.
 * Intentionally avoids forbidden browser headers (such as User-Agent) to prevent CORS issues.
 */
export async function searchRemoteCities(
  query: string,
  options?: RequestOptions
): Promise<CitySuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const cacheKey = trimmed.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  if (isNavigatorOffline()) {
    throw new LocationServiceError('offline', 'Device is offline.');
  }

  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', trimmed);
  url.searchParams.set('format', 'json');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '8');
  url.searchParams.set('featuretype', 'city');

  const res = await fetchWithTimeout(
    url.toString(),
    {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'en',
      },
    },
    options
  );

  if (res.status === 429 || res.status === 403) {
    throw new LocationServiceError('rate_limited', 'Location search rate limit reached.', res.status);
  }
  if (!res.ok) {
    throw new LocationServiceError('http_error', `Location search failed (${res.status}).`, res.status);
  }

  const raw: unknown = await res.json();
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>();
  const suggestions: CitySuggestion[] = [];

  for (const item of raw as NominatimResult[]) {
    const lat = Number.parseFloat(item.lat);
    const lon = Number.parseFloat(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const { cityName, state, country, label } = formatNominatimCity(item);
    if (!cityName) continue;

    const dedupeKey = label.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    suggestions.push({
      id: `osm-${item.place_id}`,
      source: 'osm',
      cityName,
      state,
      country,
      label,
      latitude: lat,
      longitude: lon,
    });
  }

  setBoundedCache(searchCache, cacheKey, suggestions);
  return suggestions;
}

/**
 * Resolves IANA timezone + UTC offset for coordinates via Open-Meteo,
 * falling back cleanly to a longitude-based offset estimate if offline or unreachable.
 */
export async function resolveTimezoneForCoords(
  lat: number,
  lon: number,
  options?: RequestOptions
): Promise<{ tzName: string; utcOffset: number; isFallback: boolean }> {
  const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = timezoneCache.get(cacheKey);
  if (cached) {
    return { ...cached, isFallback: false };
  }

  if (isNavigatorOffline()) {
    return {
      tzName: '',
      utcOffset: estimateTimezoneFromLongitude(lon),
      isFallback: true,
    };
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&timezone=auto&forecast_days=0&hourly=temperature_2m&forecast_hours=1`;

  try {
    const res = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } }, options);
    if (!res.ok) {
      throw new LocationServiceError('http_error', `Timezone lookup failed (${res.status}).`, res.status);
    }
    const data = (await res.json()) as { timezone?: string; utc_offset_seconds?: number };
    const tzName = typeof data.timezone === 'string' ? data.timezone : 'UTC';
    const utcOffsetSeconds = typeof data.utc_offset_seconds === 'number' ? data.utc_offset_seconds : 0;
    const utcOffset = Math.round((utcOffsetSeconds / 3600) * 2) / 2;
    const result = { tzName, utcOffset };
    setBoundedCache(timezoneCache, cacheKey, result);
    return { ...result, isFallback: false };
  } catch (err) {
    if (err instanceof LocationServiceError && err.code === 'aborted') {
      throw err;
    }
    return {
      tzName: '',
      utcOffset: estimateTimezoneFromLongitude(lon),
      isFallback: true,
    };
  }
}

export interface ManualLocationInput {
  cityName: string;
  state?: string;
  country?: string;
  latitude: string | number;
  longitude: string | number;
  timezone: string | number;
}

export function validateManualLocation(
  input: ManualLocationInput
): { ok: true; location: ResolvedLocation } | { ok: false; error: string } {
  const cityName = input.cityName.trim();
  if (!cityName) {
    return { ok: false, error: 'Please enter a city or town name.' };
  }

  const lat = typeof input.latitude === 'number' ? input.latitude : Number.parseFloat(input.latitude.trim());
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return { ok: false, error: 'Latitude must be a valid number between -90 and 90.' };
  }

  const lon = typeof input.longitude === 'number' ? input.longitude : Number.parseFloat(input.longitude.trim());
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    return { ok: false, error: 'Longitude must be a valid number between -180 and 180.' };
  }

  const tz = typeof input.timezone === 'number' ? input.timezone : Number.parseFloat(input.timezone.trim());
  if (!Number.isFinite(tz) || tz < -12 || tz > 14) {
    return { ok: false, error: 'UTC offset must be between -12 and +14 hours (e.g., 5.5 for IST).' };
  }

  return {
    ok: true,
    location: {
      cityName,
      state: (input.state ?? '').trim(),
      country: (input.country ?? '').trim(),
      latitude: lat,
      longitude: lon,
      timezone: tz,
      tzName: '',
      source: 'manual',
    },
  };
}
