import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { BirthData } from '../core/models';
import { useLanguage } from '../context/LanguageContext';
import {
  searchVerifiedCities,
  searchRemoteCities,
  resolveTimezoneForCoords,
  validateManualLocation,
  estimateTimezoneFromLongitude,
  generateClientId,
  isNavigatorOffline,
  LocationServiceError,
  type CitySuggestion,
  type ResolvedLocation,
} from '../services/locationService';
import { MapPin, AlertTriangle, Compass, WifiOff, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  onCalculate: (birth: BirthData) => void;
  isLoading: boolean;
  initialData?: BirthData;
  submitLabel?: string;
  hideTitle?: boolean;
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
  const [activeIndex, setActiveIndex]         = useState(-1);
  const [searching, setSearching]             = useState(false);
  const [resolving, setResolving]             = useState(false);
  const [searchError, setSearchError]         = useState('');
  const [isOffline, setIsOffline]             = useState<boolean>(() => isNavigatorOffline());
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
          source: 'verified',
        }
      : null
  );

  // Manual coordinates fallback panel
  const [showManual, setShowManual]   = useState(false);
  const [manualCity, setManualCity]   = useState(initialData?.cityName ?? '');
  const [manualLat, setManualLat]     = useState(initialData ? String(initialData.latitude) : '');
  const [manualLon, setManualLon]     = useState(initialData ? String(initialData.longitude) : '');
  const [manualTz, setManualTz]       = useState(initialData ? String(initialData.timezone) : '5.5');
  const [manualError, setManualError] = useState('');

  const debounceRef    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const tzAbortRef     = useRef<AbortController | null>(null);

  // Track browser online/offline state
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Abort pending requests & timers on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      searchAbortRef.current?.abort();
      tzAbortRef.current?.abort();
    };
  }, []);

  const mapLocationError = useCallback((err: unknown): string => {
    if (err instanceof LocationServiceError) {
      if (err.code === 'rate_limited') return t('form.rateLimited');
      if (err.code === 'timeout') return t('form.searchTimeout');
      if (err.code === 'offline') return t('form.offlineNotice');
    }
    return t('form.searchUnavailable');
  }, [t]);

  // Instant offline match + Debounced & abortable Nominatim search
  const handleCityInput = useCallback((val: string) => {
    setCitySearch(val);
    setResolved(null); // Always invalidate stale coordinates immediately
    setSearchError('');
    setActiveIndex(-1);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    searchAbortRef.current?.abort();

    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setSearching(false);
      return;
    }

    // 1. Instant offline match from verified CITIES catalog
    const localMatches = searchVerifiedCities(trimmed, 5);
    setSuggestions(localMatches);
    setShowSuggestions(localMatches.length > 0);

    // 2. Debounced remote search (skipped cleanly if offline)
    if (trimmed.length >= 3 && !isNavigatorOffline()) {
      debounceRef.current = setTimeout(async () => {
        const controller = new AbortController();
        searchAbortRef.current = controller;
        setSearching(true);

        try {
          const osmSuggestions = await searchRemoteCities(trimmed, {
            signal: controller.signal,
            timeoutMs: 8000,
          });
          if (controller.signal.aborted) return;

          const seenLabels = new Set(localMatches.map(m => m.label.toLowerCase()));
          const combined = [
            ...localMatches,
            ...osmSuggestions.filter(s => !seenLabels.has(s.label.toLowerCase())),
          ].slice(0, 8);

          setSuggestions(combined);
          if (combined.length === 0) {
            setSearchError(t('form.noCitiesFound'));
            setShowSuggestions(false);
          } else {
            setSearchError('');
            setShowSuggestions(true);
          }
        } catch (err) {
          if (err instanceof LocationServiceError && err.code === 'aborted') return;
          if (localMatches.length === 0) {
            setSearchError(mapLocationError(err));
          }
        } finally {
          if (searchAbortRef.current === controller) {
            setSearching(false);
          }
        }
      }, 450);
    } else if (trimmed.length >= 3 && isNavigatorOffline() && localMatches.length === 0) {
      setSearchError(t('form.offlineNotice'));
    }
  }, [t, mapLocationError]);

  // When user picks a suggestion
  const handleSelectSuggestion = useCallback(async (s: CitySuggestion) => {
    searchAbortRef.current?.abort();
    tzAbortRef.current?.abort();
    setCitySearch(s.label);
    setShowSuggestions(false);
    setSuggestions([]);
    setActiveIndex(-1);
    setSearchError('');
    setShowManual(false);
    setManualError('');

    // Verified city with bundled timezone resolves immediately offline
    if (s.source === 'verified' && s.timezone !== undefined) {
      setResolved({
        cityName: s.cityName,
        state: s.state,
        country: s.country,
        latitude: s.latitude,
        longitude: s.longitude,
        timezone: s.timezone,
        tzName: s.tzName ?? '',
        source: 'verified',
      });
      return;
    }

    // OSM result: resolve timezone with timeout & graceful longitude fallback
    const controller = new AbortController();
    tzAbortRef.current = controller;
    setResolving(true);
    try {
      const { tzName, utcOffset, isFallback } = await resolveTimezoneForCoords(
        s.latitude,
        s.longitude,
        { signal: controller.signal, timeoutMs: 8000 }
      );
      if (controller.signal.aborted) return;

      setResolved({
        cityName: s.cityName,
        state: s.state,
        country: s.country,
        latitude: s.latitude,
        longitude: s.longitude,
        timezone: utcOffset,
        tzName,
        source: 'osm',
      });
      if (isFallback) {
        setSearchError(t('form.timezoneFallback'));
      }
    } catch (err) {
      if (err instanceof LocationServiceError && err.code === 'aborted') return;
      const estimatedOffset = estimateTimezoneFromLongitude(s.longitude);
      setResolved({
        cityName: s.cityName,
        state: s.state,
        country: s.country,
        latitude: s.latitude,
        longitude: s.longitude,
        timezone: estimatedOffset,
        tzName: '',
        source: 'osm',
      });
      setSearchError(t('form.timezoneFallback'));
    } finally {
      if (tzAbortRef.current === controller) {
        setResolving(false);
      }
    }
  }, [t]);

  // Keyboard navigation for autocomplete listbox
  const handleCityKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && activeIndex < suggestions.length) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setActiveIndex(-1);
    }
  }, [showSuggestions, suggestions, activeIndex, handleSelectSuggestion]);

  const toggleManualPanel = () => {
    setShowManual(prev => {
      const next = !prev;
      if (next) {
        if (!manualCity && citySearch.trim()) setManualCity(citySearch.trim());
        if (resolved) {
          setManualCity(resolved.cityName);
          setManualLat(String(resolved.latitude));
          setManualLon(String(resolved.longitude));
          setManualTz(String(resolved.timezone));
        }
        setManualError('');
      }
      return next;
    });
  };

  const handleApplyManual = () => {
    const result = validateManualLocation({
      cityName: manualCity || citySearch,
      latitude: manualLat,
      longitude: manualLon,
      timezone: manualTz,
    });
    if (!result.ok) {
      setManualError(result.error);
      return;
    }
    setManualError('');
    setSearchError('');
    setResolved(result.location);
    setCitySearch(result.location.cityName);
    setShowSuggestions(false);
    setShowManual(false);
  };

  const handleEstimateTz = () => {
    const lon = Number.parseFloat(manualLon.trim());
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      setManualError('Enter a valid longitude (-180 to 180) first to estimate UTC offset.');
      return;
    }
    setManualError('');
    setManualTz(String(estimateTimezoneFromLongitude(lon)));
  };

  const loadSample = (s: typeof SAMPLES[0]) => {
    searchAbortRef.current?.abort();
    tzAbortRef.current?.abort();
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
      source: 'verified',
    });
    setShowSuggestions(false);
    setShowManual(false);
    setSearchError('');
    setManualError('');
  };

  const emitBirthData = (loc: ResolvedLocation) => {
    onCalculate({
      id: initialData?.id ?? generateClientId(),
      name,
      gender,
      dob,
      tob,
      latitude: loc.latitude,
      longitude: loc.longitude,
      timezone: loc.timezone,
      tzName: loc.tzName,
      cityName: loc.cityName,
      state: loc.state,
      country: loc.country,
    });
  };

  const canClickSubmit = !!name && !!dob && !!tob && (!!resolved || !!citySearch.trim()) && !isLoading && !resolving;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !dob || !tob) return;

    // Case 1: Already resolved (verified, OSM, or manual coordinates)
    if (resolved) {
      emitBirthData(resolved);
      return;
    }

    // Case 2: Manual panel is open — try applying manual coordinates directly
    if (showManual && (manualLat.trim() || manualLon.trim())) {
      const manualResult = validateManualLocation({
        cityName: manualCity || citySearch,
        latitude: manualLat,
        longitude: manualLon,
        timezone: manualTz,
      });
      if (!manualResult.ok) {
        setManualError(manualResult.error);
        return;
      }
      setManualError('');
      setResolved(manualResult.location);
      setCitySearch(manualResult.location.cityName);
      setShowManual(false);
      emitBirthData(manualResult.location);
      return;
    }

    // Case 3: City typed without clicking dropdown — auto-resolve against suggestions or verified cities
    const q = citySearch.trim().toLowerCase();
    if (!q) {
      setSearchError(language === 'mr' ? 'कृपया जन्म शहर प्रविष्ट करा.' : 'Please enter a birth city.');
      return;
    }

    const match: CitySuggestion | null =
      suggestions.find(s => s.cityName.toLowerCase() === q || s.label.toLowerCase().includes(q)) ||
      suggestions[0] ||
      searchVerifiedCities(q, 1)[0] ||
      null;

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
          source: 'verified',
        };
        setCitySearch(match.label);
        setResolved(resolvedData);
        setShowSuggestions(false);
        setSearchError('');
        emitBirthData(resolvedData);
        return;
      }

      const controller = new AbortController();
      tzAbortRef.current?.abort();
      tzAbortRef.current = controller;
      setResolving(true);
      setSearchError('');
      resolveTimezoneForCoords(match.latitude, match.longitude, {
        signal: controller.signal,
        timeoutMs: 8000,
      })
        .then(({ tzName, utcOffset }) => {
          if (controller.signal.aborted) return;
          const resolvedData: ResolvedLocation = {
            cityName: match.cityName,
            state: match.state,
            country: match.country,
            latitude: match.latitude,
            longitude: match.longitude,
            timezone: utcOffset,
            tzName,
            source: 'osm',
          };
          setCitySearch(match.label);
          setResolved(resolvedData);
          setShowSuggestions(false);
          setResolving(false);
          emitBirthData(resolvedData);
        })
        .catch(() => {
          setResolving(false);
        });
      return;
    }

    // Unresolvable without dropdown or manual entry
    const errorMsg = language === 'mr'
      ? 'अचूक अक्षांश-रेखांश निश्चित करण्यासाठी कृपया यादीतून शहराची निवड करा किंवा खाली स्वतः निर्देशांक भरा.'
      : 'Please select a city from the dropdown list or enter coordinates manually below.';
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
    <div className={hideTitle ? '' : 'card birth-form-shell'}>
      {!hideTitle && (
        <div className="form-header-block">
          <h2>{t('form.title')}</h2>
          <p className="text-sm text-secondary" style={{ margin: 0 }}>
            {t('form.subtitle')}
          </p>
        </div>
      )}

      {/* Quiet step indicator */}
      <div className="form-step-strip" aria-label="Form progress">
        {[
          { num: '1', title: t('form.fullName'), done: !!name && !!dob && !!tob },
          { num: '2', title: t('form.birthPlace'), done: !!resolved },
          { num: '3', title: t('form.submit'), done: canClickSubmit },
        ].map(st => (
          <div key={st.num} className={`form-step-item ${st.done ? 'is-done' : ''}`}>
            <span className="form-step-num">{st.num}</span>
            <span>{st.title}</span>
          </div>
        ))}
      </div>

      {/* Quick Sample Charts */}
      <div className="sample-bar">
        <span style={{ fontWeight: 600 }}>{t('form.loadSample')}</span>
        {SAMPLES.map(s => (
          <button
            key={s.label}
            className="btn btn-ghost"
            type="button"
            onClick={() => loadSample(s)}
            style={{ minHeight: 30, padding: '4px 10px', fontSize: '0.78rem', fontWeight: 500 }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        {/* Section 1: Personal Details */}
        <div style={{ marginBottom: '24px' }}>
          <h3 className="form-section-title">
            1. {t('form.fullName')} & {t('form.dob')}
          </h3>
          <div className="grid-2" style={{ gap: '14px' }}>
            {/* Name */}
            <div className="form-group" style={{ gridColumn: '1/-1', marginBottom: 0 }}>
              <label className="form-label" htmlFor="birth-full-name">{t('form.fullName')}</label>
              <input id="birth-full-name" className="form-control" placeholder={t('form.namePlaceholder')}
                value={name} onChange={e => setName(e.target.value)} required />
            </div>

            {/* DOB */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="birth-dob">{t('form.dob')}</label>
              <input id="birth-dob" className="form-control tabular-nums" type="date" value={dob}
                onChange={e => setDob(e.target.value)} required />
            </div>

            {/* TOB */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="birth-tob">{t('form.tob')}</label>
              <input id="birth-tob" className="form-control tabular-nums" type="time" value={tob}
                onChange={e => setTob(e.target.value)} required />
            </div>

            {/* Gender */}
            <div className="form-group" style={{ gridColumn: '1/-1', marginBottom: 0 }}>
              <label className="form-label" htmlFor="birth-gender">{t('form.gender')}</label>
              <select id="birth-gender" className="form-control" value={gender} onChange={e => setGender(e.target.value as BirthData['gender'])}>
                <option value="male">{t('form.male')}</option>
                <option value="female">{t('form.female')}</option>
                <option value="other">{t('form.other')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Birth Location */}
        <div style={{ marginBottom: '24px', borderTop: '1px solid var(--border-hairline)', paddingTop: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            <h3 className="form-section-title" style={{ margin: 0 }}>
              2. {t('form.birthPlace')}
            </h3>

            <button
              type="button"
              className="quiet-link-btn"
              onClick={toggleManualPanel}
              aria-expanded={showManual}
              aria-controls="manual-coordinates-panel"
              style={{
                fontSize: '0.78rem',
                padding: '4px 0',
                color: showManual || searchError ? 'var(--accent-fg)' : 'var(--text-muted)',
              }}
            >
              <Compass size={13} strokeWidth={1.75} />
              <span>{showManual ? t('form.manualToggleClose') : t('form.manualToggleOpen')}</span>
              {showManual ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>

          {/* Offline Notice Banner */}
          {isOffline && (
            <div role="status" className="alert-banner alert-banner--warn" style={{ marginBottom: '12px' }}>
              <div className="alert-banner__body">
                <WifiOff size={15} className="alert-banner__icon" />
                <span>{t('form.offlineNotice')}</span>
              </div>
            </div>
          )}

          <div className="form-group" style={{ position: 'relative', marginBottom: 0 }} onClick={e => e.stopPropagation()}>
            <label className="form-label" htmlFor="birth-city-search">
              {t('form.birthPlace')}
              <span className="text-muted" style={{ fontWeight: 400, marginLeft: 6 }}>
                {t('form.birthPlaceHint')}
              </span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="birth-city-search"
                className="form-control"
                role="combobox"
                placeholder={t('form.cityPlaceholder')}
                value={citySearch}
                autoComplete="off"
                style={{ paddingRight: (searching || resolving) ? '120px' : undefined }}
                onChange={e => handleCityInput(e.target.value)}
                onKeyDown={handleCityKeyDown}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                aria-label="Search city of birth"
                aria-autocomplete="list"
                aria-expanded={showSuggestions}
                aria-controls="city-suggestions-listbox"
                aria-activedescendant={activeIndex >= 0 && suggestions[activeIndex] ? `city-opt-${suggestions[activeIndex].id}` : undefined}
              />
              {(searching || resolving) && (
                <span
                  aria-live="polite"
                  style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    fontSize: '0.76rem', color: 'var(--accent-fg)', fontWeight: 600,
                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                  }}
                >
                  <span className="inline-spinner inline-spinner--sm" aria-hidden="true" />
                  <span>{resolving ? t('form.resolving') : t('form.searching')}</span>
                </span>
              )}
            </div>

            {/* Loading skeleton dropdown while remote city search is in flight with no local matches */}
            {searching && suggestions.length === 0 && !showManual && (
              <div
                role="status"
                aria-busy="true"
                aria-label={t('form.searching')}
                style={{
                  position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 300,
                  background: 'var(--surface-raised)', border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)', overflow: 'hidden',
                  boxShadow: 'var(--shadow-elevated)',
                }}
              >
                {[0, 1, 2].map(i => (
                  <div key={i} className="city-dropdown-skeleton">
                    <div className="skeleton skeleton-line" style={{ width: i === 0 ? '48%' : i === 1 ? '38%' : '44%' }} />
                    <div className="skeleton skeleton-line--sm" style={{ width: '26%' }} />
                  </div>
                ))}
              </div>
            )}

            {/* Suggestions dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div
                id="city-suggestions-listbox"
                role="listbox"
                aria-label="City suggestions"
                style={{
                  position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 300,
                  background: 'var(--surface-raised)', border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)', overflow: 'hidden',
                  boxShadow: 'var(--shadow-elevated)', maxHeight: 280, overflowY: 'auto',
                }}
              >
                {suggestions.map((s, idx) => {
                  const isHighlighted = idx === activeIndex;
                  return (
                    <div
                      key={s.id}
                      id={`city-opt-${s.id}`}
                      role="option"
                      aria-selected={isHighlighted}
                      onMouseDown={e => { e.preventDefault(); handleSelectSuggestion(s); }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      style={{
                        padding: '10px 14px', cursor: 'pointer',
                        borderBottom: '1px solid var(--border-hairline)',
                        fontSize: '0.84rem',
                        background: isHighlighted ? 'var(--brand-glow)' : 'transparent',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                          {s.cityName}
                        </span>
                        {s.source === 'verified' && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--accent-fg)', fontWeight: 600 }}>
                            · Verified
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted" style={{ flexShrink: 0 }}>
                        {[s.state, s.country].filter(Boolean).join(', ')}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Search error / hint */}
            {searchError && (
              <div role="alert" className="alert-banner alert-banner--danger" style={{ marginTop: 10 }}>
                <div className="alert-banner__body">
                  <AlertTriangle size={15} className="alert-banner__icon" />
                  <span>{searchError}</span>
                </div>
                {!showManual && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={toggleManualPanel}
                    style={{ fontSize: '0.74rem', minHeight: 30, padding: '4px 10px' }}
                  >
                    {t('form.manualToggleOpen')}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Manual Coordinate & Timezone Fallback Panel */}
          {showManual && (
            <div id="manual-coordinates-panel" className="manual-coords-panel fade-in">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Compass size={14} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                <span style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                  {t('form.manualTitle')}
                </span>
              </div>

              <div className="grid-2" style={{ gap: '12px' }}>
                <div className="form-group" style={{ gridColumn: '1/-1', marginBottom: 0 }}>
                  <label className="form-label" htmlFor="manual-city">{t('form.manualPlaceLabel')}</label>
                  <input
                    id="manual-city"
                    className="form-control"
                    placeholder={t('form.manualPlacePlaceholder')}
                    value={manualCity}
                    onChange={e => setManualCity(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="manual-lat">{t('form.latitude')} (-90 to 90)</label>
                  <input
                    id="manual-lat"
                    className="form-control tabular-nums"
                    type="number"
                    step="0.0001"
                    min="-90"
                    max="90"
                    placeholder="e.g. 23.1765"
                    value={manualLat}
                    onChange={e => setManualLat(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="manual-lon">{t('form.longitude')} (-180 to 180)</label>
                  <input
                    id="manual-lon"
                    className="form-control tabular-nums"
                    type="number"
                    step="0.0001"
                    min="-180"
                    max="180"
                    placeholder="e.g. 75.7885"
                    value={manualLon}
                    onChange={e => setManualLon(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1/-1', marginBottom: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                    <label className="form-label" htmlFor="manual-tz" style={{ marginBottom: 0 }}>
                      {t('form.utcOffset')} (e.g. 5.5 for IST, 0 for UTC, -5 for EST)
                    </label>
                    <button
                      type="button"
                      className="quiet-link-btn"
                      onClick={handleEstimateTz}
                      style={{ fontSize: '0.74rem', padding: '2px 0', color: 'var(--accent-fg)' }}
                    >
                      {t('form.manualEstimateTz')}
                    </button>
                  </div>
                  <input
                    id="manual-tz"
                    className="form-control tabular-nums"
                    type="number"
                    step="0.5"
                    min="-12"
                    max="14"
                    placeholder="5.5"
                    value={manualTz}
                    onChange={e => setManualTz(e.target.value)}
                  />
                </div>
              </div>

              {manualError && (
                <div role="alert" className="alert-banner alert-banner--danger" style={{ marginTop: '12px' }}>
                  <div className="alert-banner__body">
                    <AlertTriangle size={14} className="alert-banner__icon" />
                    <span>{manualError}</span>
                  </div>
                </div>
              )}

              <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => { setShowManual(false); setManualError(''); }}
                >
                  {t('profile.cancel')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleApplyManual}
                >
                  {t('form.manualApply')}
                </button>
              </div>
            </div>
          )}

          {/* Resolving timezone skeleton preview */}
          {resolving && !resolved && (
            <div className="resolved-location-panel" role="status" aria-busy="true" aria-label={t('form.resolving')}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <div className="skeleton skeleton-line" style={{ width: '46%' }} />
                <div className="skeleton skeleton-line--sm" style={{ width: '88px' }} />
              </div>
              <div className="resolved-coords-grid">
                {[0, 1, 2, 3].map(i => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div className="skeleton skeleton-line--sm" style={{ width: '55%' }} />
                    <div className="skeleton skeleton-line" style={{ width: '78%' }} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Resolved Location Summary (Flush Editorial Hairline Strip) */}
          {resolved && (
            <div className="resolved-location-panel fade-in" style={{ padding: 0, overflow: 'hidden', background: 'var(--surface-raised)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', padding: '12px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                  <MapPin size={14} strokeWidth={1.75} style={{ color: 'var(--accent-fg)', flexShrink: 0 }} />
                  <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                    {[resolved.cityName, resolved.state, resolved.country].filter(Boolean).join(', ')}
                  </span>
                </div>
                <span className="font-mono" style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--accent-fg)' }}>
                  {t('form.locationResolved')} · {resolved.source === 'manual' ? t('form.manualBadge') : 'Auto'}
                </span>
              </div>

              <div className={`kpi-strip ${resolved.tzName ? '' : 'kpi-strip--3'} kpi-strip--flush`}>
                {[
                  { label: t('form.latitude'),  value: resolved.latitude.toFixed(4) + '°' },
                  { label: t('form.longitude'), value: resolved.longitude.toFixed(4) + '°' },
                  { label: t('form.utcOffset'), value: `UTC${resolved.timezone >= 0 ? '+' : ''}${resolved.timezone}` },
                  ...(resolved.tzName ? [{ label: t('form.timezone'), value: resolved.tzName }] : []),
                ].map(({ label, value }) => (
                  <div key={label} className="kpi-cell" style={{ padding: '10px 14px' }}>
                    <div className="kpi-label">{label}</div>
                    <div className="kpi-value font-mono" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                      {value}
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-xs text-muted" style={{ margin: 0, padding: '8px 14px', borderTop: '1px solid var(--border-hairline)', background: 'var(--surface-overlay)' }}>
                {resolved.source === 'manual' ? t('form.manualAttribution') : t('form.geoAttribution')}
              </p>
            </div>
          )}

          {/* No-location hint when city box is empty */}
          {!resolved && !searching && !resolving && !showManual && citySearch.length === 0 && (
            <p className="text-xs text-muted" style={{ marginTop: '8px', marginBottom: 0 }}>
              {t('form.emptyCityHint')}
            </p>
          )}
        </div>

        {/* Section 3: Submit Footer */}
        <div style={{
          paddingTop: '18px',
          borderTop: '1px solid var(--border-hairline)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
        }}>
          <button
            className="btn btn-primary form-submit-btn"
            type="submit"
            disabled={!canClickSubmit}
            aria-busy={isLoading || resolving}
            title={!resolved ? (language === 'mr' ? 'अचूक अक्षांश-रेखांश निश्चित करण्यासाठी कृपया यादीतून शहराची निवड करा.' : 'Please select a city from the dropdown list to confirm coordinates.') : ''}
            style={{ minHeight: 44, padding: '10px 28px', fontSize: '0.94rem' }}
          >
            {(isLoading || resolving) && <span className="inline-spinner inline-spinner--sm" aria-hidden="true" />}
            <span>{isLoading || resolving ? t('form.calculating') : (submitLabel ?? t('form.submit'))}</span>
          </button>
          {!resolved && !resolving && (
            <p className="text-xs" style={{ margin: 0, color: searchError ? 'var(--danger-fg)' : 'var(--text-muted)' }}>
              {searchError ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <AlertTriangle size={13} /> {searchError}
                </span>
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
