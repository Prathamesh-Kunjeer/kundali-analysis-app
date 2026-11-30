import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { BirthData } from '../core/models';
import { CITIES } from '../data/cities';
import { useLanguage } from '../context/LanguageContext';
import { Sparkles, MapPin, AlertTriangle } from 'lucide-react';

interface Props {
  onCalculate: (birth: BirthData) => void;
  isLoading: boolean;
  initialData?: BirthData;
  submitLabel?: string;
  hideTitle?: boolean;
}

// ─── Types ───────────────────────────────────────────────────────────────────

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

interface CitySuggestion {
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

interface ResolvedLocation {
  cityName: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: number;   // UTC numeric offset e.g. 5.5
  tzName: string;     // IANA e.g. "Asia/Kolkata"
}

// ─── Sample Charts ──────────────────────────────────────────────────────────

const SAMPLES: { label: string; birth: BirthData }[] = [
  {
    label: 'Swami Vivekananda',
    birth: {
      name: 'Swami Vivekananda', gender: 'male', dob: '1863-01-12', tob: '06:33',
      latitude: 22.5726, longitude: 88.3639, timezone: 5.5, tzName: 'Asia/Kolkata',
      cityName: 'Kolkata', state: 'West Bengal', country: 'India',
    },
  },
  {
    label: 'Mahatma Gandhi',
    birth: {
      name: 'Mahatma Gandhi', gender: 'male', dob: '1869-10-02', tob: '07:11',
      latitude: 21.6420, longitude: 69.6080, timezone: 5.5, tzName: 'Asia/Kolkata',
      cityName: 'Porbandar', state: 'Gujarat', country: 'India',
    },
  },
  {
    label: 'Indira Gandhi',
    birth: {
      name: 'Indira Gandhi', gender: 'female', dob: '1917-11-19', tob: '23:11',
      latitude: 25.4358, longitude: 81.8463, timezone: 5.5, tzName: 'Asia/Kolkata',
      cityName: 'Allahabad', state: 'Uttar Pradesh', country: 'India',
    },
  },
];

// ─── Geocoding helpers ───────────────────────────────────────────────────────

// Search cities via Nominatim (OpenStreetMap) — free, no API key required
async function searchCities(query: string): Promise<NominatimResult[]> {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'json');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '8');
  url.searchParams.set('featuretype', 'city');

  const res = await fetch(url.toString(), {
    headers: {
      'User-Agent': 'JyotishVeda-KundaliApp/1.0 (contact: jyotishveda@example.com)',
      'Accept-Language': 'en',
    },
  });
  if (!res.ok) throw new Error('Location search failed');
  return res.json();
}

// Resolve IANA timezone + UTC offset from lat/lon via Open-Meteo (free, no key)
async function resolveTimezone(lat: number, lon: number): Promise<{ tzName: string; utcOffset: number }> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto&forecast_days=0&hourly=temperature_2m&forecast_hours=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Timezone lookup failed');
  const data = await res.json();
  const tzName: string = data.timezone ?? 'UTC';
  const utcOffsetSeconds: number = data.utc_offset_seconds ?? 0;
  const utcOffset = Math.round((utcOffsetSeconds / 3600) * 2) / 2; // round to 0.5 step
  return { tzName, utcOffset };
}

function cityLabel(r: NominatimResult): string {
  const a = r.address;
  const city = a.city ?? a.town ?? a.village ?? a.municipality ?? '';
  const state = a.state ?? a.county ?? '';
  const country = a.country ?? '';
  return [city, state, country].filter(Boolean).join(', ');
}

function extractCity(r: NominatimResult): string {
  const a = r.address;
  return a.city ?? a.town ?? a.village ?? a.municipality ?? r.display_name.split(',')[0].trim();
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function BirthForm({ onCalculate, isLoading, initialData, submitLabel, hideTitle }: Props) {
  const { t, language } = useLanguage();
  // Personal fields
  const [name, setName]     = useState(initialData?.name ?? '');
  const [gender, setGender] = useState(initialData?.gender ?? 'male');
  const [dob, setDob]       = useState(initialData?.dob ?? '');
  const [tob, setTob]       = useState(initialData?.tob ?? '12:00');

  // Location resolution
  const initialCityLabel = initialData
    ? [initialData.cityName, initialData.state, initialData.country].filter(Boolean).join(', ')
    : '';
  const [citySearch, setCitySearch]           = useState(initialCityLabel);
  const [suggestions, setSuggestions]         = useState<CitySuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching]             = useState(false);
  const [resolving, setResolving]             = useState(false);
  const [searchError, setSearchError]         = useState('');
  const [resolved, setResolved]               = useState<ResolvedLocation | null>(
    initialData
      ? {
          cityName: initialData.cityName,
          state: initialData.state ?? '',
          country: initialData.country,
          latitude: initialData.latitude,
          longitude: initialData.longitude,
          timezone: initialData.timezone,
          tzName: initialData.tzName ?? '',
        }
      : null
  );

  // Sync state if initialData changes
  useEffect(() => {
    if (initialData) {
      setName(initialData.name ?? '');
      setGender(initialData.gender ?? 'male');
      setDob(initialData.dob ?? '');
      setTob(initialData.tob ?? '12:00');
      const locLabel = [initialData.cityName, initialData.state, initialData.country].filter(Boolean).join(', ');
      setCitySearch(locLabel);
      setResolved({
        cityName: initialData.cityName,
        state: initialData.state ?? '',
        country: initialData.country,
        latitude: initialData.latitude,
        longitude: initialData.longitude,
        timezone: initialData.timezone,
        tzName: initialData.tzName ?? '',
      });
    }
  }, [initialData]);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Instant local match + Debounced Nominatim search
  const handleCityInput = useCallback((val: string) => {
    setCitySearch(val);
    setResolved(null); // CRITICAL: Always invalidate previous coordinates immediately
    setSearchError('');
    setSuggestions([]);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setShowSuggestions(false);
      return;
    }

    // 1. Instant match from verified CITIES repository
    const q = trimmed.toLowerCase();
    const localMatches: CitySuggestion[] = CITIES.filter(c =>
      c.name.toLowerCase().includes(q) ||
      (c.state && c.state.toLowerCase().includes(q)) ||
      c.country.toLowerCase().includes(q)
    ).slice(0, 5).map(c => ({
      id: `verified-${c.name}-${c.country}`,
      source: 'verified' as const,
      cityName: c.name,
      state: c.state || '',
      country: c.country,
      label: [c.name, c.state, c.country].filter(Boolean).join(', '),
      latitude: c.latitude,
      longitude: c.longitude,
      timezone: c.timezone,
      tzName: c.timezone === 5.5 && c.country === 'India' ? 'Asia/Kolkata' : '',
    }));

    if (localMatches.length > 0) {
      setSuggestions(localMatches);
      setShowSuggestions(true);
    }

    // 2. Debounced search from OpenStreetMap Nominatim for international / smaller towns
    if (trimmed.length >= 3) {
      debounceRef.current = setTimeout(async () => {
        setSearching(true);
        try {
          const results = await searchCities(trimmed);
          const osmSuggestions: CitySuggestion[] = results.map(r => {
            const city = extractCity(r);
            const state = r.address.state ?? r.address.county ?? '';
            const country = r.address.country ?? '';
            return {
              id: `osm-${r.place_id}`,
              source: 'osm' as const,
              cityName: city,
              state,
              country,
              label: cityLabel(r),
              latitude: parseFloat(r.lat),
              longitude: parseFloat(r.lon),
            };
          });

          // Combine with local matches avoiding exact duplicates
          const seenLabels = new Set(localMatches.map(m => m.label.toLowerCase()));
          const combined = [
            ...localMatches,
            ...osmSuggestions.filter(s => !seenLabels.has(s.label.toLowerCase())),
          ].slice(0, 8);

          setSuggestions(combined);
          if (combined.length === 0 && localMatches.length === 0) {
            setSearchError(t('form.noCitiesFound'));
          } else {
            setSearchError('');
            setShowSuggestions(true);
          }
        } catch {
          if (localMatches.length === 0) {
            setSearchError(t('form.searchUnavailable'));
          }
        } finally {
          setSearching(false);
        }
      }, 450);
    }
  }, [t]);

  // When user picks a suggestion
  const handleSelectSuggestion = useCallback(async (s: CitySuggestion) => {
    setCitySearch(s.label);
    setShowSuggestions(false);
    setSuggestions([]);
    setSearchError('');

    // If verified city with known timezone, resolve immediately with zero network delay
    if (s.source === 'verified' && s.timezone !== undefined) {
      setResolved({
        cityName: s.cityName,
        state: s.state,
        country: s.country,
        latitude: s.latitude,
        longitude: s.longitude,
        timezone: s.timezone,
        tzName: s.tzName ?? '',
      });
      return;
    }

    // For OSM results, resolve timezone via Open-Meteo
    setResolving(true);
    try {
      const { tzName, utcOffset } = await resolveTimezone(s.latitude, s.longitude);
      setResolved({
        cityName: s.cityName,
        state: s.state,
        country: s.country,
        latitude: s.latitude,
        longitude: s.longitude,
        timezone: utcOffset,
        tzName,
      });
    } catch {
      // Fallback: estimate UTC offset from longitude (±15° per hour)
      const estimatedOffset = Math.round((s.longitude / 15) * 2) / 2;
      setResolved({
        cityName: s.cityName,
        state: s.state,
        country: s.country,
        latitude: s.latitude,
        longitude: s.longitude,
        timezone: estimatedOffset,
        tzName: '',
      });
      setSearchError(t('form.timezoneFallback'));
    } finally {
      setResolving(false);
    }
  }, [t]);

  const loadSample = (s: typeof SAMPLES[0]) => {
    setName(s.birth.name);
    setGender(s.birth.gender);
    setDob(s.birth.dob);
    setTob(s.birth.tob);
    setCitySearch(`${s.birth.cityName}, ${s.birth.state ?? ''}, ${s.birth.country}`.replace(', ,', ','));
    setResolved({
      cityName: s.birth.cityName,
      state: s.birth.state ?? '',
      country: s.birth.country,
      latitude: s.birth.latitude,
      longitude: s.birth.longitude,
      timezone: s.birth.timezone,
      tzName: s.birth.tzName ?? '',
    });
    setShowSuggestions(false);
    setSearchError('');
  };

  const canClickSubmit = !!name && !!dob && !!tob && !!citySearch.trim() && !isLoading && !resolving;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !dob || !tob) return;

    // Case 1: Already resolved location
    if (resolved) {
      onCalculate({
        id: initialData?.id ?? crypto.randomUUID(),
        name, gender, dob, tob,
        latitude: resolved.latitude,
        longitude: resolved.longitude,
        timezone: resolved.timezone,
        tzName: resolved.tzName,
        cityName: resolved.cityName,
        state: resolved.state,
        country: resolved.country,
      });
      return;
    }

    // Case 2: City entered but user didn't click dropdown item -> Auto-resolve or show clear inline message
    const q = citySearch.trim().toLowerCase();
    if (!q) {
      setSearchError(language === 'mr' ? 'कृपया जन्म शहर प्रविष्ट करा.' : 'Please enter a birth city.');
      return;
    }

    // Attempt to match with existing suggestions or local verified CITIES
    let match: CitySuggestion | null = suggestions.find(s =>
      s.cityName.toLowerCase() === q || s.label.toLowerCase().includes(q)
    ) || suggestions[0] || null;

    if (!match) {
      const local = CITIES.find(c =>
        c.name.toLowerCase() === q ||
        c.name.toLowerCase().startsWith(q) ||
        c.name.toLowerCase().includes(q)
      );
      if (local) {
        match = {
          id: `verified-${local.name}-${local.country}`,
          source: 'verified' as const,
          cityName: local.name,
          state: local.state || '',
          country: local.country,
          label: [local.name, local.state, local.country].filter(Boolean).join(', '),
          latitude: local.latitude,
          longitude: local.longitude,
          timezone: local.timezone,
          tzName: local.timezone === 5.5 && local.country === 'India' ? 'Asia/Kolkata' : '',
        };
      }
    }

    if (match) {
      if (match.source === 'verified' && match.timezone !== undefined) {
        const resolvedData: ResolvedLocation = {
          cityName: match.cityName,
          state: match.state,
          country: match.country,
          latitude: match.latitude,
          longitude: match.longitude,
          timezone: match.timezone,
          tzName: match.tzName ?? '',
        };
        setCitySearch(match.label);
        setResolved(resolvedData);
        setShowSuggestions(false);
        setSearchError('');
        onCalculate({
          id: initialData?.id ?? crypto.randomUUID(),
          name, gender, dob, tob,
          latitude: resolvedData.latitude,
          longitude: resolvedData.longitude,
          timezone: resolvedData.timezone,
          tzName: resolvedData.tzName,
          cityName: resolvedData.cityName,
          state: resolvedData.state,
          country: resolvedData.country,
        });
        return;
      } else {
        // Asynchronous resolution via Open-Meteo
        setResolving(true);
        setSearchError('');
        resolveTimezone(match.latitude, match.longitude).then(({ tzName, utcOffset }) => {
          const resolvedData: ResolvedLocation = {
            cityName: match!.cityName,
            state: match!.state,
            country: match!.country,
            latitude: match!.latitude,
            longitude: match!.longitude,
            timezone: utcOffset,
            tzName,
          };
          setCitySearch(match!.label);
          setResolved(resolvedData);
          setShowSuggestions(false);
          setResolving(false);
          onCalculate({
            id: initialData?.id ?? crypto.randomUUID(),
            name, gender, dob, tob,
            latitude: resolvedData.latitude,
            longitude: resolvedData.longitude,
            timezone: resolvedData.timezone,
            tzName: resolvedData.tzName,
            cityName: resolvedData.cityName,
            state: resolvedData.state,
            country: resolvedData.country,
          });
        }).catch(() => {
          const estimatedOffset = Math.round((match!.longitude / 15) * 2) / 2;
          const resolvedData: ResolvedLocation = {
            cityName: match!.cityName,
            state: match!.state,
            country: match!.country,
            latitude: match!.latitude,
            longitude: match!.longitude,
            timezone: estimatedOffset,
            tzName: '',
          };
          setCitySearch(match!.label);
          setResolved(resolvedData);
          setShowSuggestions(false);
          setResolving(false);
          onCalculate({
            id: initialData?.id ?? crypto.randomUUID(),
            name, gender, dob, tob,
            latitude: resolvedData.latitude,
            longitude: resolvedData.longitude,
            timezone: resolvedData.timezone,
            tzName: resolvedData.tzName,
            cityName: resolvedData.cityName,
            state: resolvedData.state,
            country: resolvedData.country,
          });
        });
        return;
      }
    }

    // Unresolvable without dropdown selection: show clear required message
    const errorMsg = language === 'mr'
      ? 'अचूक अक्षांश-रेखांश निश्चित करण्यासाठी कृपया यादीतून शहराची निवड करा.'
      : 'Please select a city from the dropdown list to confirm coordinates.';
    setSearchError(errorMsg);
    if (suggestions.length > 0) {
      setShowSuggestions(true);
    }
  };

  // Close suggestions on outside click
  useEffect(() => {
    const handler = () => setShowSuggestions(false);
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  return (
    <div className={hideTitle ? '' : 'card card-gold'} style={hideTitle ? {} : { maxWidth: 840, margin: '1.5rem auto' }}>
      {!hideTitle && (
        <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 54, height: 54, borderRadius: '50%', background: 'var(--brand-glow)',
            border: '1.5px solid var(--border-gold)', marginBottom: '0.6rem',
            boxShadow: 'var(--shadow-glow-gold)'
          }}>
            <Sparkles size={24} color="var(--brand-400)" />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.35rem' }}>
            {t('form.title')}
          </h2>
          <p className="text-sm text-secondary" style={{ maxWidth: 540, marginInline: 'auto' }}>
            {t('form.subtitle')}
          </p>
        </div>
      )}

      {/* Multi-step progress visual indicator */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '0.5rem',
        marginBottom: '1.5rem',
      }}>
        {[
          { num: '01', title: t('form.fullName'), done: !!name && !!dob && !!tob },
          { num: '02', title: t('form.birthPlace'), done: !!resolved },
          { num: '03', title: t('form.submit'), done: canClickSubmit },
        ].map(st => (
          <div
            key={st.num}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.65rem',
              borderRadius: 'var(--radius-sm)',
              background: st.done ? 'var(--brand-glow)' : 'var(--surface-overlay)',
              border: `1px solid ${st.done ? 'var(--border-brand)' : 'var(--border-subtle)'}`,
              transition: 'all 0.2s',
            }}
          >
            <span style={{
              fontWeight: 800,
              fontSize: '0.72rem',
              color: st.done ? 'var(--brand-400)' : 'var(--text-muted)',
            }}>
              {st.num}
            </span>
            <span style={{
              fontSize: '0.76rem',
              fontWeight: st.done ? 600 : 400,
              color: st.done ? 'var(--text-primary)' : 'var(--text-muted)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {st.title}
            </span>
          </div>
        ))}
      </div>

      {/* Sample Charts */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        padding: '0.6rem 0.85rem',
        background: 'var(--surface-overlay)',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-subtle)'
      }}>
        <span className="text-xs text-muted" style={{ fontWeight: 600 }}>{t('form.loadSample')}</span>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {SAMPLES.map(s => (
            <button key={s.label} className="btn btn-ghost inline-flex items-center gap-1.5" type="button"
              onClick={() => loadSample(s)}
              style={{ padding: '0.2rem 0.65rem', fontSize: '0.75rem', borderRadius: 'var(--radius-xs)', background: 'var(--surface-raised)' }}>
              <Sparkles size={11} color="var(--brand-400)" />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Step 1: Personal Details */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--brand-400)', fontWeight: 700, marginBottom: '0.6rem' }}>
            01 · {t('form.fullName')} & {t('form.dob')}
          </div>
          <div className="grid-2" style={{ gap: '0.85rem' }}>
            {/* Name */}
            <div className="form-group" style={{ gridColumn: '1/-1' }}>
              <label className="form-label">{t('form.fullName')}</label>
              <input className="form-control" placeholder={t('form.namePlaceholder')}
                value={name} onChange={e => setName(e.target.value)} required />
            </div>

            {/* DOB */}
            <div className="form-group">
              <label className="form-label">{t('form.dob')}</label>
              <input className="form-control" type="date" value={dob}
                onChange={e => setDob(e.target.value)} required />
            </div>

            {/* TOB */}
            <div className="form-group">
              <label className="form-label">{t('form.tob')}</label>
              <input className="form-control" type="time" value={tob}
                onChange={e => setTob(e.target.value)} required />
            </div>

            {/* Gender */}
            <div className="form-group" style={{ gridColumn: '1/-1' }}>
              <label className="form-label">{t('form.gender')}</label>
              <select className="form-control" value={gender} onChange={e => setGender(e.target.value as BirthData['gender'])}>
                <option value="male">{t('form.male')}</option>
                <option value="female">{t('form.female')}</option>
                <option value="other">{t('form.other')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Step 2: Birth Location (Nominatim) */}
        <div style={{ marginBottom: '1.5rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
          <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--brand-400)', fontWeight: 700, marginBottom: '0.6rem' }}>
            02 · {t('form.birthPlace')}
          </div>

          <div className="form-group" style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
            <label className="form-label">
              {t('form.birthPlace')}
              <span className="text-muted" style={{ fontWeight: 400, textTransform: 'none', marginLeft: 6 }}>
                {t('form.birthPlaceHint')}
              </span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-control"
                placeholder={t('form.cityPlaceholder')}
                value={citySearch}
                autoComplete="off"
                onChange={e => handleCityInput(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                aria-label="Search city of birth"
                aria-autocomplete="list"
                aria-expanded={showSuggestions}
              />
              {(searching || resolving) && (
                <span style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  fontSize: '0.78rem', color: 'var(--brand-400)', fontWeight: 600
                }}>
                  {resolving ? t('form.resolving') : t('form.searching')}
                </span>
              )}
            </div>

            {/* Suggestions dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div style={{
                position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 300,
                background: 'var(--surface-raised)', border: '1px solid var(--border-brand)',
                borderRadius: 'var(--radius-md)', overflow: 'hidden',
                boxShadow: 'var(--shadow-elevated)', maxHeight: 280, overflowY: 'auto',
              }}>
                {suggestions.map(s => (
                  <div key={s.id}
                    onMouseDown={e => { e.preventDefault(); handleSelectSuggestion(s); }}
                    style={{
                      padding: '0.65rem 0.95rem', cursor: 'pointer',
                      borderBottom: '1px solid var(--border-subtle)',
                      fontSize: '0.84rem',
                    }}
                    className="flex justify-between items-center"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        {s.cityName}
                      </span>
                      {s.source === 'verified' && (
                        <span className="badge badge-gold" style={{ fontSize: '0.62rem', padding: '0.1rem 0.4rem' }}>
                          Verified
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted" style={{ marginLeft: 8, flexShrink: 0 }}>
                      {[s.state, s.country].filter(Boolean).join(', ')}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Search error / hint */}
            {searchError && (
              <div
                role="alert"
                style={{
                  marginTop: 8,
                  padding: '0.55rem 0.85rem',
                  borderRadius: 'var(--radius-xs)',
                  background: 'var(--danger-bg, rgba(168, 54, 38, 0.18))',
                  border: '1px solid var(--danger-fg, #fc8181)',
                  color: 'var(--danger-fg, #fc8181)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <AlertTriangle size={15} />
                <span>{searchError}</span>
              </div>
            )}
          </div>

          {/* Resolved Location Card */}
          {resolved && (
            <div className="fade-in" style={{
              background: 'var(--brand-glow)',
              border: '1px solid var(--border-brand)',
              borderRadius: 'var(--radius-md)',
              padding: '0.95rem 1.15rem',
              marginTop: '0.85rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <MapPin size={16} color="var(--brand-400)" />
                <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--brand-400)' }}>
                  {t('form.locationResolved')}
                </span>
                <span className="badge badge-gold" style={{ fontSize: '0.65rem' }}>Auto</span>
              </div>

              <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '0.6rem' }}>
                {[resolved.cityName, resolved.state, resolved.country].filter(Boolean).join(', ')}
              </div>

              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '0.5rem 1rem', fontSize: '0.8rem',
              }}>
                {[
                  { label: t('form.latitude'),  value: resolved.latitude.toFixed(4) + '°' },
                  { label: t('form.longitude'), value: resolved.longitude.toFixed(4) + '°' },
                  { label: t('form.utcOffset'), value: `UTC${resolved.timezone >= 0 ? '+' : ''}${resolved.timezone}` },
                  ...(resolved.tzName ? [{ label: t('form.timezone'), value: resolved.tzName }] : []),
                ].map(({ label, value }) => (
                  <div key={label} style={{ background: 'var(--surface-overlay)', padding: '0.35rem 0.6rem', borderRadius: 'var(--radius-xs)' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {label}
                    </span>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                      {value}
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-xs text-muted" style={{ marginTop: '0.6rem', fontSize: '0.7rem' }}>
                {t('form.geoAttribution')}
              </p>
            </div>
          )}

          {/* No-location hint when city box is empty */}
          {!resolved && !searching && !resolving && citySearch.length === 0 && (
            <p className="text-xs text-muted" style={{ marginTop: '0.5rem' }}>
              {t('form.emptyCityHint')}
            </p>
          )}
        </div>

        {/* Step 3: Submit Button */}
        <div style={{
          marginTop: '1.5rem',
          paddingTop: '1.25rem',
          borderTop: '1px solid var(--border-subtle)',
          textAlign: 'center',
        }}>
          <button
            className="btn btn-primary"
            type="submit"
            disabled={!canClickSubmit}
            title={!resolved ? (language === 'mr' ? 'अचूक अक्षांश-रेखांश निश्चित करण्यासाठी कृपया यादीतून शहराची निवड करा.' : 'Please select a city from the dropdown list to confirm coordinates.') : ''}
            style={{
              padding: '0.85rem 2.75rem',
              fontSize: '1rem',
              fontWeight: 700,
              boxShadow: (resolved || canClickSubmit) ? 'var(--shadow-glow-gold)' : undefined,
            }}
          >
            {isLoading || resolving ? t('form.calculating') : (submitLabel ?? (
              <span className="flex items-center justify-center gap-2">
                <Sparkles size={16} />
                <span>{t('form.submit')}</span>
              </span>
            ))}
          </button>
          {!resolved && !resolving && (
            <p className="text-xs" style={{ marginTop: '0.6rem', color: searchError ? 'var(--danger-fg, #fc8181)' : 'var(--text-muted)' }}>
              {searchError ? (
                <span className="flex items-center justify-center gap-1.5"><AlertTriangle size={13} /> {searchError}</span>
              ) : (
                t('form.selectCityToEnable')
              )}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
