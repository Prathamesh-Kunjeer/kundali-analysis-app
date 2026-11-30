import React from 'react';
import type { KundaliChart, Planet } from '../../core/models';
import type { Profile } from '../../utils/profiles';
import { validateProfileLocation } from '../../utils/locationValidator';
import { PLANET_LABELS } from '../../core/constants';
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
  Sparkles,
  AlertTriangle,
  Clock,
  Award,
  Layers,
  ArrowRight,
  Briefcase,
  Coins,
  Heart,
  Activity,
  Zap,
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
  return new Date(d).toLocaleDateString(lang === 'mr' ? 'mr-IN' : 'en-IN', { month:'short', year:'numeric' });
}

function renderThemeIcon(iconKey: string) {
  switch (iconKey) {
    case 'career':
      return <Briefcase size={18} strokeWidth={1.75} />;
    case 'wealth':
      return <Coins size={18} strokeWidth={1.75} />;
    case 'relationships':
      return <Heart size={18} strokeWidth={1.75} />;
    case 'health':
      return <Activity size={18} strokeWidth={1.75} />;
    case 'strength':
      return <Zap size={18} strokeWidth={1.75} />;
    case 'growth':
      return <Target size={18} strokeWidth={1.75} />;
    default:
      return <Sparkles size={18} strokeWidth={1.75} />;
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

  const rajaYogas  = yogas.filter(y => ['RajaYoga','Mahapurusha','DhanaYoga'].includes(y.category));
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

  return (
    <div className="fade-in" style={{ display:'flex', flexDirection:'column', gap:'1.75rem' }}>
      {/* Location Verification Alert if coordinates mismatch */}
      {locationValidation.isMismatch && (
        <div className="location-alert-box" style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap',
          gap: '0.75rem', padding: '0.75rem 1.15rem', borderRadius: 'var(--radius-md)',
          background: 'rgba(217, 79, 79, 0.08)', border: '1px solid var(--danger-fg)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.84rem', color: 'var(--text-primary)' }}>
            <AlertTriangle size={18} strokeWidth={1.75} style={{ color: 'var(--danger-fg)', flexShrink: 0 }} />
            <span>
              <b>{t('common.locationVerificationNeeded')}:</b> {locationValidation.reason || locationString}
            </span>
          </div>
          {onEditProfile && (
            <button className="btn btn-primary" style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }} onClick={onEditProfile}>
              {t('common.fixLocation')}
            </button>
          )}
        </div>
      )}

      {/* ─── HERO IDENTITY BANNER ────────────────────────────────────────── */}
      <div className="card card-hero">
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'1rem', marginBottom:'1.5rem' }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:'0.75rem' }}>
              <div style={{
                width: 44, height: 44, borderRadius: 'var(--radius-md)',
                background: 'var(--brand-glow)', border: '1px solid var(--border-brand)',
                display: 'grid', placeItems: 'center', color: 'var(--brand-400)',
                flexShrink: 0,
              }}>
                <Sparkles size={22} strokeWidth={1.75} />
              </div>
              <div>
                <h2 style={{ fontSize:'1.45rem', fontWeight:800, margin:0, color:'var(--text-primary)', letterSpacing:'0.02em' }}>
                  {birthData.name || (language === 'mr' ? 'जन्मकुंडली विश्लेषण' : 'Natal Chart')}
                </h2>
                <div style={{ fontSize:'0.82rem', color:'var(--text-secondary)', marginTop:'0.2rem' }}>
                  {birthData.dob} · {birthData.tob} · <b>{locationString}</b>
                </div>
              </div>
            </div>
          </div>
          <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap' }}>
            <span className="badge badge-gold" style={{ fontSize:'0.75rem', padding:'0.3rem 0.75rem' }}>
              Lahiri {chart.ayanamsha.toFixed(3)}°
            </span>
            <span className="badge badge-subtle" style={{ fontSize:'0.75rem', padding:'0.3rem 0.75rem' }}>
              {latFormatted}, {lonFormatted}
            </span>
            <span className="badge badge-subtle" style={{ fontSize:'0.75rem', padding:'0.3rem 0.75rem' }}>
              {tzFormatted}{birthData.tzName ? ` (${birthData.tzName})` : ''}
            </span>
          </div>
        </div>

        {/* 4 Celestial Pillar Badges (Reflows into 2x2 grid on mobile) */}
        <div className="overview-pillars-grid">
          {/* Lagna */}
          <div style={{
            background:'var(--surface-overlay)',
            padding:'0.9rem 1.1rem',
            borderRadius:'var(--radius-md)',
            border:'1px solid var(--border-subtle)',
            borderLeft:'3.5px solid var(--brand-400)',
          }}>
            <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.06em', fontWeight:600, display:'flex', alignItems:'center', gap:'0.35rem' }}>
              <Compass size={13} strokeWidth={1.75} style={{ color: 'var(--brand-400)' }} />
              <span>{t('overview.natalLagna')}</span>
            </div>
            <div style={{ fontSize:'1.25rem', fontWeight:800, color:'var(--text-primary)', marginTop:'0.2rem' }}>
              {formatSign(lagnaSign)}
            </div>
            <div style={{ fontSize:'0.75rem', color:'var(--text-secondary)', marginTop:'0.15rem' }}>
              {t('common.lord')}: <b style={{ color:'var(--brand-400)' }}>{formatPlanet(lagnaLord)}</b>
            </div>
          </div>

          {/* Moon Sign */}
          <div style={{
            background:'var(--surface-overlay)',
            padding:'0.9rem 1.1rem',
            borderRadius:'var(--radius-md)',
            border:'1px solid var(--border-subtle)',
            borderLeft:'3.5px solid #7b9fd4',
          }}>
            <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.06em', fontWeight:600, display:'flex', alignItems:'center', gap:'0.35rem' }}>
              <Moon size={13} strokeWidth={1.75} style={{ color: '#7b9fd4' }} />
              <span>{t('overview.moonSign')}</span>
            </div>
            <div style={{ fontSize:'1.25rem', fontWeight:800, color:'var(--text-primary)', marginTop:'0.2rem' }}>
              {formatSign(moonSign)}
            </div>
            <div style={{ fontSize:'0.75rem', color:'var(--text-secondary)', marginTop:'0.15rem' }}>
              {t('common.mindComfort')}
            </div>
          </div>

          {/* Sun Sign */}
          <div style={{
            background:'var(--surface-overlay)',
            padding:'0.9rem 1.1rem',
            borderRadius:'var(--radius-md)',
            border:'1px solid var(--border-subtle)',
            borderLeft:'3.5px solid #e07b39',
          }}>
            <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.06em', fontWeight:600, display:'flex', alignItems:'center', gap:'0.35rem' }}>
              <Sun size={13} strokeWidth={1.75} style={{ color: '#e07b39' }} />
              <span>{t('overview.sunSign')}</span>
            </div>
            <div style={{ fontSize:'1.25rem', fontWeight:800, color:'var(--text-primary)', marginTop:'0.2rem' }}>
              {formatSign(sunSign)}
            </div>
            <div style={{ fontSize:'0.75rem', color:'var(--text-secondary)', marginTop:'0.15rem' }}>
              {t('common.vitalitySoul')}
            </div>
          </div>

          {/* Nakshatra */}
          <div style={{
            background:'var(--surface-overlay)',
            padding:'0.9rem 1.1rem',
            borderRadius:'var(--radius-md)',
            border:'1px solid var(--border-subtle)',
            borderLeft:'3.5px solid #c060a0',
          }}>
            <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.06em', fontWeight:600, display:'flex', alignItems:'center', gap:'0.35rem' }}>
              <Sparkles size={13} strokeWidth={1.75} style={{ color: '#c060a0' }} />
              <span>{t('overview.nakshatraPada')}</span>
            </div>
            <div style={{ fontSize:'1.18rem', fontWeight:800, color:'var(--text-primary)', marginTop:'0.2rem' }}>
              {janmaNakshatra.name}
            </div>
            <div style={{ fontSize:'0.75rem', color:'var(--text-secondary)', marginTop:'0.15rem' }}>
              {t('common.pada')} {janmaNakshatraPada}
            </div>
          </div>
        </div>
      </div>

      {/* ─── DESKTOP 2-COLUMN WORKSPACE ──────────────────────────────────── */}
      <div className="grid-desktop-2">
        {/* ─── LEFT COLUMN: What stands out in your Kundali? ───────────── */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>
          <div>
            <h3 style={{
              fontSize:'1.2rem',
              fontWeight:800,
              color:'var(--text-primary)',
              letterSpacing:'0.02em',
              margin:0,
              display:'flex',
              alignItems:'center',
              gap:'0.5rem',
            }}>
              <Sparkles size={18} strokeWidth={1.75} style={{ color: 'var(--brand-400)' }} />
              <span>{language === 'mr' ? 'तुमच्या कुंडलीत काय विशेष दिसून येते?' : 'What stands out in your Kundali?'}</span>
            </h3>
            <p style={{ fontSize:'0.82rem', color:'var(--text-muted)', marginTop:'0.25rem' }}>
              {language === 'mr'
                ? 'महत्त्वाचे ग्रह, भाव आणि योगांवर आधारित सोप्या भाषेतील जीवन पैलू.'
                : 'Key personal themes distilled from planetary combinations and house relationships.'}
            </p>
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            {themes.map((th, idx) => {
              const borderCol = th.level === 'positive'
                ? 'var(--semantic-supportive-border)'
                : th.level === 'caution'
                ? 'var(--semantic-challenging-border)'
                : 'var(--semantic-neutral-border)';
              return (
                <div
                  key={idx}
                  className="card-insight card-interactive"
                  style={{ borderLeftColor: borderCol }}
                  onClick={() => th.targetTab && onNavigate && onNavigate(th.targetTab)}
                >
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:'0.5rem' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
                      <span style={{ display:'inline-flex', alignItems:'center', color:'var(--brand-400)' }}>
                        {renderThemeIcon(th.icon)}
                      </span>
                      <span style={{ fontWeight:700, fontSize:'0.94rem', color:'var(--text-primary)' }}>{th.title}</span>
                    </div>
                    <span className={`badge ${th.level === 'positive' ? 'badge-supportive' : th.level === 'caution' ? 'badge-challenging' : 'badge-neutral'}`}>
                      {th.level === 'positive' ? (language === 'mr' ? 'शुभ / अनुकूल' : 'Supportive') : th.level === 'caution' ? (language === 'mr' ? 'सजगता आवश्यक' : 'Mindful') : (language === 'mr' ? 'मध्यम' : 'Neutral')}
                    </span>
                  </div>

                  <div className="insight-title" style={{ marginTop:'0.15rem' }}>
                    {th.headline}
                  </div>

                  <p className="editorial-text" style={{ fontSize:'0.86rem', color:'var(--text-secondary)', lineHeight:1.65, margin:0 }}>
                    {th.body}
                  </p>

                  {th.targetTab && (
                    <div style={{ fontSize:'0.76rem', fontWeight:600, color:'var(--text-muted)', marginTop:'0.35rem', display:'flex', alignItems:'center', gap:'0.35rem' }}>
                      <span>{language === 'mr' ? 'सविस्तर विश्लेषण पहा' : 'Explore details'}</span>
                      <ArrowRight size={13} strokeWidth={2} style={{ color: 'var(--brand-400)' }} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ─── RIGHT COLUMN: Context Panels ────────────────────────────── */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>
          {/* Running Dasha Card */}
          <div className="card">
            <div className="card-header">
              <span className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <Clock size={16} strokeWidth={1.75} style={{ color: 'var(--brand-400)' }} />
                <span>{language === 'mr' ? 'चालू महादशा व वेळ' : 'Running Dasha Period'}</span>
              </span>
              {onNavigate && (
                <button
                  className="btn btn-ghost"
                  style={{ fontSize:'0.74rem', padding:'0.2rem 0.55rem', display:'inline-flex', alignItems:'center', gap:'0.25rem' }}
                  onClick={() => onNavigate('dasha')}
                >
                  <span>{language === 'mr' ? 'दशा टाइमलाइन' : 'Timeline'}</span>
                  <ArrowRight size={12} strokeWidth={2} />
                </button>
              )}
            </div>

            {curMaha ? (
              <div>
                <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', marginBottom:'0.75rem' }}>
                  <div style={{
                    width:42, height:42, borderRadius:'50%',
                    background:`${PC[curMaha.planet]}18`, border:`2px solid ${PC[curMaha.planet]}`,
                    display:'grid', placeItems:'center', color:PC[curMaha.planet],
                    flexShrink: 0,
                  }}>
                    <PlanetGlyph planet={curMaha.planet} size={20} color={PC[curMaha.planet]} />
                  </div>
                  <div>
                    <div style={{ fontSize:'1.1rem', fontWeight:800, color:'var(--text-primary)' }}>
                      <span style={{ color:'var(--brand-400)' }}>{formatPlanet(curMaha.planet)}</span> {language === 'mr' ? 'महादशा' : 'Mahadasha'}
                    </div>
                    <div style={{ fontSize:'0.78rem', color:'var(--text-muted)' }}>
                      {formatDate(curMaha.startDate, language)} — {formatDate(curMaha.endDate, language)}
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                {(() => {
                  const now = Date.now();
                  const start = new Date(curMaha.startDate).getTime();
                  const end = new Date(curMaha.endDate).getTime();
                  const pct = Math.min(100, Math.max(0, Math.round(((now - start) / (end - start)) * 100)));
                  return (
                    <div className="strength-bar" style={{ height:6, marginBottom:'0.85rem' }}>
                      <div
                        className="strength-fill"
                        style={{
                          width:`${pct}%`,
                          background:'linear-gradient(90deg, var(--brand-500), var(--brand-300))',
                        }}
                      />
                    </div>
                  );
                })()}

                <div className="grid-2" style={{ gap:'0.6rem', fontSize:'0.8rem' }}>
                  {curAntar && (
                    <div style={{ background:'var(--surface-overlay)', border:'1px solid var(--border-subtle)', padding:'0.55rem 0.75rem', borderRadius:'var(--radius-sm)' }}>
                      <div style={{ fontSize:'0.7rem', color:'var(--text-muted)' }}>{language === 'mr' ? 'अंतर्दशा' : 'Antardasha'}</div>
                      <div style={{ fontWeight:700, color:'var(--text-primary)', marginTop:'0.1rem', display:'flex', alignItems:'center', gap:'0.35rem' }}>
                        <PlanetGlyph planet={curAntar.planet} size={14} color={PC[curAntar.planet]} />
                        <span style={{ color:'var(--brand-400)' }}>{formatPlanet(curAntar.planet)}</span>
                      </div>
                    </div>
                  )}
                  <div style={{ background:'var(--surface-overlay)', border:'1px solid var(--border-subtle)', padding:'0.55rem 0.75rem', borderRadius:'var(--radius-sm)' }}>
                    <div style={{ fontSize:'0.7rem', color:'var(--text-muted)' }}>{language === 'mr' ? 'जन्मावेळची शिल्लक' : 'Balance at birth'}</div>
                    <div style={{ fontWeight:700, color:'var(--text-primary)', marginTop:'0.1rem' }}>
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
              <div className="card-header">
                <span className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Award size={16} strokeWidth={1.75} style={{ color: 'var(--brand-400)' }} />
                  <span>{language === 'mr' ? 'प्रमुख राजयोग' : 'Notable Raj Yogas'}</span>
                </span>
                <span className="badge badge-gold">
                  {rajaYogas.length} {language === 'mr' ? 'योग' : 'detected'}
                </span>
              </div>
              <p style={{ fontSize:'0.82rem', color:'var(--text-secondary)', marginBottom:'0.85rem', lineHeight:1.6 }}>
                {language === 'mr'
                  ? 'हे कुंडलीतील विशेष शुभ ग्रह योग आहेत — जे जीवनात प्रगती आणि यश दर्शवतात.'
                  : 'Special planetary combinations indicating areas where your chart has notable potential.'}
              </p>
              <div style={{ display:'flex', flexWrap:'wrap', gap:'0.55rem' }}>
                {topYogas.map(y => (
                  <div
                    key={y.id}
                    className="card-interactive"
                    style={{
                      padding:'0.45rem 0.85rem', borderRadius:'var(--radius-sm)',
                      background:'var(--surface-overlay)', border:'1px solid var(--border-subtle)',
                      fontSize:'0.8rem', color:'var(--text-primary)', fontWeight:600,
                      display:'inline-flex', alignItems:'center', gap:'0.35rem',
                    }}
                    onClick={() => onNavigate && onNavigate('yogas')}
                  >
                    <Award size={13} strokeWidth={1.75} style={{ color:'var(--brand-400)', flexShrink:0 }} />
                    <span>{y.name}</span>
                    <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', marginLeft:'0.2rem', fontWeight:400 }}>
                      ({y.strength})
                    </span>
                  </div>
                ))}
              </div>
              {onNavigate && (
                <button
                  className="btn btn-ghost mt-3"
                  style={{ width:'100%', fontSize:'0.78rem', justifyContent:'center', display:'inline-flex', alignItems:'center', gap:'0.35rem' }}
                  onClick={() => onNavigate('yogas')}
                >
                  <span>{language === 'mr' ? 'सर्व राजयोग व नियम पहा' : 'View all Raj Yogas & rules'}</span>
                  <ArrowRight size={13} strokeWidth={2} />
                </button>
              )}
            </div>
          )}

          {/* Doshas Status Card */}
          <div className="card">
            <div className="card-header">
              <span className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <AlertTriangle size={16} strokeWidth={1.75} style={{ color: 'var(--brand-400)' }} />
                <span>{language === 'mr' ? 'दोष स्थिती' : 'Dosha Status'}</span>
              </span>
              {onNavigate && (
                <button
                  className="btn btn-ghost"
                  style={{ fontSize:'0.74rem', padding:'0.2rem 0.55rem', display:'inline-flex', alignItems:'center', gap:'0.25rem' }}
                  onClick={() => onNavigate('doshas')}
                >
                  <span>{language === 'mr' ? 'तपशील' : 'Details'}</span>
                  <ArrowRight size={12} strokeWidth={2} />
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
              const cls = (isNot || isCanc) ? 'badge-teal' : dosha.severity === 'High' ? 'badge-crimson' : 'badge-gold';
              return (
                <div key={label} className="info-row" style={{ padding:'0.45rem 0' }}>
                  <span className="label" style={{ fontWeight:500 }}>{label}</span>
                  <span className={`badge ${cls}`}>{statusLabel}</span>
                </div>
              );
            })}
          </div>

          {/* Key Planet Snapshot Card */}
          <div className="card">
            <div className="card-header">
              <span className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <Layers size={16} strokeWidth={1.75} style={{ color: 'var(--brand-400)' }} />
                <span>{language === 'mr' ? 'मुख्य ग्रह स्थिती' : 'Key Planetary Placements'}</span>
              </span>
              {onNavigate && (
                <button
                  className="btn btn-ghost"
                  style={{ fontSize:'0.74rem', padding:'0.2rem 0.55rem', display:'inline-flex', alignItems:'center', gap:'0.25rem' }}
                  onClick={() => onNavigate('chart')}
                >
                  <span>{language === 'mr' ? 'कुंडली पहा' : 'View Kundali'}</span>
                  <ArrowRight size={12} strokeWidth={2} />
                </button>
              )}
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(130px, 1fr))', gap:'0.6rem' }}>
              {(['Sun','Moon','Ascendant'] as Planet[]).map(p => {
                const pos = p === 'Ascendant' ? chart.ascendant : chart.planets[p];
                const name = p === 'Ascendant'
                  ? (language === 'mr' ? 'लग्न' : 'Lagna')
                  : formatPlanet(p);
                const col  = p === 'Ascendant' ? 'var(--brand-400)' : PC[p];
                return (
                  <div key={p} style={{ background:'var(--surface-overlay)', padding:'0.65rem 0.8rem', borderRadius:'var(--radius-sm)' }}>
                    <div style={{ fontSize:'0.82rem', fontWeight:700, color:col, marginBottom:'0.2rem', display:'flex', alignItems:'center', gap:'0.35rem' }}>
                      <PlanetGlyph planet={p} size={15} color={col} />
                      <span>{name}</span>
                    </div>
                    <div style={{ fontSize:'0.78rem', color:'var(--text-primary)', fontWeight:600 }}>
                      {formatSign(pos.sign)}
                    </div>
                    <div style={{ fontSize:'0.72rem', color:'var(--text-muted)' }}>
                      H{pos.house} · {pos.dmsString}
                    </div>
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
