import React from 'react';
import type { KundaliChart, Planet } from '../../core/models';
import type { Profile } from '../../utils/profiles';
import { validateProfileLocation } from '../../utils/locationValidator';
import { useLanguage } from '../../context/LanguageContext';
import {
  synthesizeCareerStatus,
  synthesizeWealthResources,
  synthesizeRelationships,
  synthesizeHealthVitality,
  synthesizeMajorStrength,
  synthesizeGrowthFocus,
  type LifeTheme,
} from '../../core/domainSynthesis';

import { usePlanetColors } from '../../utils/planetColors';
import {
  Compass,
  Moon,
  Sun,
  AlertTriangle,
  Clock,
  Award,
  Layers,
  ArrowRight,
  Briefcase,
  Coins,
  Heart,
  Activity,
  Target,
} from 'lucide-react';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';

interface Props {
  chart: KundaliChart;
  onNavigate?: (tab: string) => void;
  profile?: Profile | null;
  onEditProfile?: () => void;
}

function formatDate(d: Date, lang: string = 'en') {
  return new Date(d).toLocaleDateString(lang === 'mr' ? 'mr-IN' : 'en-IN', { month: 'short', year: 'numeric' });
}

function renderThemeIcon(iconKey: string) {
  switch (iconKey) {
    case 'career':
      return <Briefcase size={15} strokeWidth={1.75} />;
    case 'wealth':
      return <Coins size={15} strokeWidth={1.75} />;
    case 'relationships':
      return <Heart size={15} strokeWidth={1.75} />;
    case 'health':
      return <Activity size={15} strokeWidth={1.75} />;
    case 'strength':
      return <Award size={15} strokeWidth={1.75} />;
    case 'growth':
      return <Target size={15} strokeWidth={1.75} />;
    default:
      return <Compass size={15} strokeWidth={1.75} />;
  }
}

export default function Overview({ chart, onNavigate, profile, onEditProfile }: Props) {
  const { language, t, formatPlanet, formatSign } = useLanguage();
  const PC = usePlanetColors();
  const {
    birthData, lagnaSign, lagnaLord, moonSign, sunSign,
    janmaNakshatra, janmaNakshatraPada, dasha, doshas, yogas,
  } = chart;

  const curMaha = dasha.currentMahadasha;
  const curAntar = dasha.currentAntardasha;
  const manglik  = doshas.find(d => d.id === 'manglik');
  const kaalSarp = doshas.find(d => d.id === 'kaal_sarp');
  const sadeSati = doshas.find(d => d.id === 'sade_sati');

  const rajaYogas  = yogas.filter(y => ['RajaYoga', 'Mahapurusha', 'DhanaYoga'].includes(y.category));
  const topYogas   = rajaYogas.slice(0, 4);

  // ─── Classical Vedic Domain Synthesis (BPHS House Lords, Dignities, Aspects, Yogas, Dashas) ───
  const themes: LifeTheme[] = [
    synthesizeCareerStatus(chart, language),
    synthesizeWealthResources(chart, language),
    synthesizeRelationships(chart, language),
    synthesizeHealthVitality(chart, language),
    synthesizeMajorStrength(chart, language),
    synthesizeGrowthFocus(chart, language),
  ];

  const locationString = [birthData.cityName, birthData.state, birthData.country].filter(Boolean).join(', ');
  const lat = birthData.latitude;
  const lon = birthData.longitude;
  const latFormatted = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const lonFormatted = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
  const tzOffset = birthData.timezone;
  const tzFormatted = `UTC${tzOffset >= 0 ? '+' : ''}${tzOffset}`;

  const locationValidation = profile?.locationNeedsVerification
    ? { isMismatch: true, reason: language === 'mr' ? 'जन्मस्थानाचे निर्देशांक पडताळणे आवश्यक आहे' : 'Stored coordinates may not match the birth city.' }
    : validateProfileLocation(birthData);

  const mahaProgress = curMaha
    ? (() => {
        const now = Date.now();
        const start = new Date(curMaha.startDate).getTime();
        const end = new Date(curMaha.endDate).getTime();
        return Math.min(100, Math.max(0, Math.round(((now - start) / (end - start)) * 100)));
      })()
    : 0;

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Location Verification Alert if coordinates mismatch */}
      {locationValidation.isMismatch && (
        <div role="alert" className="location-alert-box alert-banner alert-banner--danger">
          <div className="alert-banner__body" style={{ color: 'var(--text-primary)' }}>
            <AlertTriangle size={16} strokeWidth={1.75} className="alert-banner__icon" style={{ color: 'var(--danger-fg)' }} />
            <span>
              <strong>{t('common.locationVerificationNeeded')}:</strong> {locationValidation.reason || locationString}
            </span>
          </div>
          {onEditProfile && (
            <button type="button" className="btn btn-primary" style={{ fontSize: '0.78rem', minHeight: 32, padding: '4px 12px' }} onClick={onEditProfile}>
              {t('common.fixLocation')}
            </button>
          )}
        </div>
      )}

      {/* ─── HERO IDENTITY BANNER (FLAT TONAL + HAIRLINE PILLAR STRIP) ──── */}
      <section className="card-hero">
        <div className="hero-header-row">
          <div>
            <h2 className="hero-native-name">
              {birthData.name || (language === 'mr' ? 'जन्मकुंडली विश्लेषण' : 'Natal Chart')}
            </h2>
            <div className="hero-meta-line">
              <span>{birthData.dob}</span>
              <span className="meta-sep" aria-hidden="true">·</span>
              <span>{birthData.tob}</span>
              <span className="meta-sep" aria-hidden="true">·</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{locationString}</span>
            </div>
          </div>

          <div className="hero-tech-meta">
            <span style={{ color: 'var(--accent-fg)', fontWeight: 600 }}>Lahiri {chart.ayanamsha.toFixed(3)}°</span>
            <span className="meta-sep" aria-hidden="true">·</span>
            <span>{latFormatted}, {lonFormatted}</span>
            <span className="meta-sep" aria-hidden="true">·</span>
            <span>{tzFormatted}{birthData.tzName ? ` (${birthData.tzName})` : ''}</span>
          </div>
        </div>

        {/* 4 Celestial Pillars — Single Unified Hairline Strip (4-col desktop / 2x2 mobile) */}
        <div className="pillars-strip">
          <div className="pillar-cell">
            <div className="pillar-label">
              <Compass size={13} strokeWidth={1.75} style={{ color: 'var(--accent-fg)' }} />
              <span>{t('overview.natalLagna')}</span>
            </div>
            <div className="pillar-value">{formatSign(lagnaSign)}</div>
            <div className="pillar-sub">
              {t('common.lord')}: <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{formatPlanet(lagnaLord)}</strong>
            </div>
          </div>

          <div className="pillar-cell">
            <div className="pillar-label">
              <Moon size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span>{t('overview.moonSign')}</span>
            </div>
            <div className="pillar-value">{formatSign(moonSign)}</div>
            <div className="pillar-sub tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
              H{chart.planets.Moon.house} · {chart.planets.Moon.dmsString}
            </div>
          </div>

          <div className="pillar-cell">
            <div className="pillar-label">
              <Sun size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span>{t('overview.sunSign')}</span>
            </div>
            <div className="pillar-value">{formatSign(sunSign)}</div>
            <div className="pillar-sub tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
              H{chart.planets.Sun.house} · {chart.planets.Sun.dmsString}
            </div>
          </div>

          <div className="pillar-cell">
            <div className="pillar-label">
              <Layers size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span>{t('overview.nakshatraPada')}</span>
            </div>
            <div className="pillar-value">{janmaNakshatra.name}</div>
            <div className="pillar-sub tabular-nums">
              {t('common.pada')} {janmaNakshatraPada}
            </div>
          </div>
        </div>
      </section>

      {/* ─── DESKTOP 2-COLUMN WORKSPACE ──────────────────────────────────── */}
      <div className="grid-desktop-2">
        {/* ─── LEFT COLUMN: Unified Editorial Synthesis List ──────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="section-heading-block">
            <h3 className="section-heading-title">
              {language === 'mr' ? 'तुमच्या कुंडलीत काय विशेष दिसून येते?' : 'What stands out in your Kundali'}
            </h3>
            <span className="section-heading-sub tabular-nums">
              {themes.length} {language === 'mr' ? 'पैलू' : 'domains'}
            </span>
          </div>

          <div className="editorial-list">
            {themes.map((th, idx) => (
              <button
                key={idx}
                type="button"
                className="editorial-row"
                onClick={() => th.targetTab && onNavigate && onNavigate(th.targetTab)}
              >
                <div className="editorial-row-top">
                  <span className="editorial-row-cat">
                    <span style={{ display: 'inline-flex', alignItems: 'center', color: 'var(--text-muted)', flexShrink: 0 }}>
                      {renderThemeIcon(th.icon)}
                    </span>
                    <span>{th.title}</span>
                  </span>
                  <span className={`badge ${th.level === 'positive' ? 'badge-supportive' : th.level === 'caution' ? 'badge-challenging' : 'badge-neutral'}`}>
                    {th.level === 'positive'
                      ? (language === 'mr' ? 'शुभ / अनुकूल' : 'Supportive')
                      : th.level === 'caution'
                      ? (language === 'mr' ? 'सजगता आवश्यक' : 'Mindful')
                      : (language === 'mr' ? 'मध्यम' : 'Neutral')}
                  </span>
                </div>

                <div className="editorial-row-headline">{th.headline}</div>
                <p className="editorial-row-body">{th.body}</p>

                {th.targetTab && (
                  <span className="editorial-row-cta">
                    <span>{language === 'mr' ? 'सविस्तर विश्लेषण पहा' : 'Explore details'}</span>
                    <ArrowRight size={12} strokeWidth={1.75} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ─── RIGHT COLUMN: Astronomical Context Panels ──────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Running Dasha Card */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">
                <Clock size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                <span>{language === 'mr' ? 'चालू महादशा व वेळ' : 'Running Dasha Period'}</span>
              </span>
              {onNavigate && (
                <button
                  type="button"
                  className="quiet-link-btn"
                  onClick={() => onNavigate('dasha')}
                >
                  <span>{language === 'mr' ? 'दशा टाइमलाइन' : 'Timeline'}</span>
                  <ArrowRight size={12} strokeWidth={1.75} />
                </button>
              )}
            </div>

            {curMaha ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '12px', marginBottom: '10px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <PlanetGlyph planet={curMaha.planet} size={18} color={PC[curMaha.planet]} />
                    <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      <span style={{ color: 'var(--accent-fg)' }}>{formatPlanet(curMaha.planet)}</span>{' '}
                      {language === 'mr' ? 'महादशा' : 'Mahadasha'}
                    </span>
                  </div>
                  <span className="tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {formatDate(curMaha.startDate, language)} — {formatDate(curMaha.endDate, language)} · {mahaProgress}%
                  </span>
                </div>

                {/* Progress Track */}
                <div className="strength-bar" style={{ height: 4 }}>
                  <div
                    className="strength-fill"
                    style={{ width: `${mahaProgress}%`, background: 'var(--accent-fill)' }}
                  />
                </div>

                {/* Flush 2-Column Hairline Strip (Antardasha + Birth Balance) */}
                <div className="dasha-meta-strip">
                  {curAntar && (
                    <div className="dasha-meta-cell">
                      <div className="dasha-meta-label">{language === 'mr' ? 'अंतर्दशा' : 'Antardasha'}</div>
                      <div className="dasha-meta-val">
                        <PlanetGlyph planet={curAntar.planet} size={14} color={PC[curAntar.planet]} />
                        <span>{formatPlanet(curAntar.planet)}</span>
                      </div>
                    </div>
                  )}
                  <div className="dasha-meta-cell">
                    <div className="dasha-meta-label">{language === 'mr' ? 'जन्मावेळची शिल्लक' : 'Balance at birth'}</div>
                    <div className="dasha-meta-val tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
                      {dasha.birthBalance.balanceYears}{language === 'mr' ? ' वर्षे ' : 'y '}{dasha.birthBalance.balanceMonths}{language === 'mr' ? ' महिने' : 'm'}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-muted text-sm">
                {language === 'mr' ? 'सध्याची दशा निश्चित करता आली नाही.' : 'Unable to determine current dasha period.'}
              </p>
            )}
          </div>

          {/* Top Raj Yogas Card */}
          {topYogas.length > 0 && (
            <div className="card">
              <div className="card-header" style={{ marginBottom: '6px' }}>
                <span className="card-title">
                  <Award size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                  <span>{language === 'mr' ? 'प्रमुख राजयोग' : 'Notable Raj Yogas'}</span>
                </span>
                <span className="metadata-text tabular-nums">
                  {rajaYogas.length} {language === 'mr' ? 'योग' : 'detected'}
                </span>
              </div>
              <div className="yoga-compact-list">
                {topYogas.map(y => (
                  <button
                    key={y.id}
                    type="button"
                    className="yoga-compact-row"
                    onClick={() => onNavigate && onNavigate('yogas')}
                  >
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{y.name}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      <span>{y.strength}</span>
                      <ArrowRight size={12} strokeWidth={1.75} />
                    </span>
                  </button>
                ))}
              </div>
              {onNavigate && (
                <button
                  type="button"
                  className="quiet-link-footer"
                  onClick={() => onNavigate('yogas')}
                >
                  <span>{language === 'mr' ? 'सर्व राजयोग व नियम पहा' : 'View all Raj Yogas & rules'}</span>
                  <ArrowRight size={13} strokeWidth={1.75} />
                </button>
              )}
            </div>
          )}

          {/* Doshas Status Card */}
          <div className="card">
            <div className="card-header" style={{ marginBottom: '4px' }}>
              <span className="card-title">
                <AlertTriangle size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                <span>{language === 'mr' ? 'दोष स्थिती' : 'Dosha Status'}</span>
              </span>
              {onNavigate && (
                <button
                  type="button"
                  className="quiet-link-btn"
                  onClick={() => onNavigate('doshas')}
                >
                  <span>{language === 'mr' ? 'तपशील' : 'Details'}</span>
                  <ArrowRight size={12} strokeWidth={1.75} />
                </button>
              )}
            </div>
            {[
              { label: language === 'mr' ? 'मांगलिक दोष' : 'Manglik Dosha', dosha: manglik },
              { label: language === 'mr' ? 'कालसर्प दोष' : 'Kaal Sarp Dosha', dosha: kaalSarp },
              { label: language === 'mr' ? 'साडेसाती' : 'Sade Sati', dosha: sadeSati },
            ].map(({ label, dosha }) => {
              if (!dosha) return null;
              const isNot = !dosha.isPresent;
              const isCanc = dosha.isCancelled;
              const statusLabel = isNot
                ? (language === 'mr' ? 'नाही' : 'Not Present')
                : isCanc
                ? (language === 'mr' ? 'दोष निवारण' : 'Cancelled')
                : (language === 'mr' ? (dosha.severity === 'High' ? 'तीव्र' : dosha.severity === 'Medium' ? 'मध्यम' : 'सौम्य') : dosha.severity);
              const cls = (isNot || isCanc) ? 'badge-teal' : dosha.severity === 'High' ? 'badge-crimson' : 'badge-neutral';
              return (
                <div key={label} className="info-row">
                  <span className="label" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</span>
                  <span className={`badge ${cls}`}>{statusLabel}</span>
                </div>
              );
            })}
          </div>

          {/* Key Planetary Placements — Tabular Hairline Rows */}
          <div className="card">
            <div className="card-header" style={{ marginBottom: '6px' }}>
              <span className="card-title">
                <Layers size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                <span>{language === 'mr' ? 'मुख्य ग्रह स्थिती' : 'Key Planetary Placements'}</span>
              </span>
              {onNavigate && (
                <button
                  type="button"
                  className="quiet-link-btn"
                  onClick={() => onNavigate('chart')}
                >
                  <span>{language === 'mr' ? 'कुंडली पहा' : 'View Kundali'}</span>
                  <ArrowRight size={12} strokeWidth={1.75} />
                </button>
              )}
            </div>
            <div className="placements-list">
              {(['Ascendant', 'Moon', 'Sun'] as Planet[]).map(p => {
                const pos = p === 'Ascendant' ? chart.ascendant : chart.planets[p];
                const name = p === 'Ascendant'
                  ? (language === 'mr' ? 'लग्न' : 'Lagna')
                  : formatPlanet(p);
                const col = p === 'Ascendant' ? 'var(--accent-fg)' : PC[p];
                return (
                  <div key={p} className="placement-row">
                    <span className="placement-planet" style={{ color: col }}>
                      <PlanetGlyph planet={p} size={14} color={col} />
                      <span>{name}</span>
                    </span>
                    <span className="placement-sign">{formatSign(pos.sign)}</span>
                    <span className="placement-coords">
                      H{pos.house} · {pos.dmsString}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
