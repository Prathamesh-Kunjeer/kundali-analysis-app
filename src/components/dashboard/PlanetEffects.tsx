import React, { useState, useEffect, useMemo } from 'react';
import type { KundaliChart } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import { useLanguage } from '../../context/LanguageContext';
import { usePlanetColors } from '../../utils/planetColors';
import {
  analyzePlanetBalance,
  ALL_NINE_PLANETS,
  type PlanetName,
  type PlanetBalanceAnalysis
} from '../../core/planetDeepDive';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';
import {
  Orbit,
  Award,
  Flame,
  Sparkles,
  AlertTriangle,
  Eye,
  Check,
} from 'lucide-react';

interface Props {
  chart: KundaliChart;
  initialPlanet?: PlanetName;
}

export default function PlanetEffects({ chart, initialPlanet }: Props) {
  const { language, t, formatPlanet, formatSign } = useLanguage();
  const PC = usePlanetColors();
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetName>(
    initialPlanet && ALL_NINE_PLANETS.includes(initialPlanet) ? initialPlanet : 'Sun'
  );
  const [mobileColumnTab, setMobileColumnTab] = useState<'supports' | 'caution'>('supports');

  useEffect(() => {
    if (initialPlanet && ALL_NINE_PLANETS.includes(initialPlanet)) {
      setSelectedPlanet(initialPlanet);
    }
  }, [initialPlanet]);

  // Compute deep dive analysis for all 9 planets
  const planetAnalyses = useMemo(() => {
    const map: Partial<Record<PlanetName, PlanetBalanceAnalysis>> = {};
    for (const p of ALL_NINE_PLANETS) {
      map[p] = analyzePlanetBalance(p, chart, language === 'mr' ? 'mr' : 'en');
    }
    return map as Record<PlanetName, PlanetBalanceAnalysis>;
  }, [chart, language]);

  const activeAnalysis = planetAnalyses[selectedPlanet];
  const meta = PLANET_LABELS[selectedPlanet];
  const col = PC[selectedPlanet];

  // Helper for dot indicator color
  const getDotColor = (balance: 'Benefic' | 'Mixed' | 'Challenged') => {
    if (balance === 'Benefic') return '#10b981'; // Emerald
    if (balance === 'Challenged') return '#ef4444'; // Crimson
    return '#f59e0b'; // Amber
  };

  const getDotTitle = (balance: 'Benefic' | 'Mixed' | 'Challenged') => {
    if (language === 'mr') {
      if (balance === 'Benefic') return 'शुभ फलदायी';
      if (balance === 'Challenged') return 'आव्हानात्मक';
      return 'मिश्र';
    }
    if (balance === 'Benefic') return 'Supportive / Benefic';
    if (balance === 'Challenged') return 'Challenged / Friction';
    return 'Mixed Balance';
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* ─── Top Header Card ─────────────────────────────────────────────── */}
      <div className="card card-hero" style={{ padding: '1.4rem 1.6rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Orbit size={20} color="var(--brand-400)" />
              <span>{language === 'mr' ? '९ ग्रह: शुभ विरुद्ध अशुभ सूक्ष्म परीक्षण' : '9 Grahas: Benefic vs. Malefic Deep Dive'}</span>
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.3rem', marginBottom: 0, lineHeight: 1.5 }}>
              {language === 'mr'
                ? 'प्रत्येक ग्रहाचे स्थान, अधिपत्य, मिळालेली दृष्टी आणि युती यांच्या आधारे तयार केलेले वैयक्तिक फलादेश.'
                : 'Deterministic evaluation of functional roles, dignity, house lordship, incoming conjunctions, and Parashari Drishtis.'}
            </p>
          </div>

          {/* Quick Balance Legend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
              {language === 'mr' ? 'शुभ' : 'Benefic'}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
              {language === 'mr' ? 'मिश्र' : 'Mixed'}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
              {language === 'mr' ? 'आव्हानात्मक' : 'Challenged'}
            </span>
          </div>
        </div>
      </div>

      {/* ─── Horizontal 9-Planet Selector Pill Bar ──────────────────────── */}
      <div
        className="planet-pill-rail"
        style={{
          display: 'flex',
          gap: '0.55rem',
          overflowX: 'auto',
          paddingBottom: '0.4rem',
          scrollbarWidth: 'thin',
        }}
        role="tablist"
        aria-label="Planet Selector"
      >
        {ALL_NINE_PLANETS.map((p) => {
          const itemAnalysis = planetAnalyses[p];
          const isSelected = selectedPlanet === p;
          const pCol = PC[p];
          const dotCol = getDotColor(itemAnalysis.overallBalance);

          return (
            <button
              key={p}
              role="tab"
              aria-selected={isSelected}
              onClick={(e) => {
                setSelectedPlanet(p);
                (e.currentTarget as HTMLElement).scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                padding: '0.55rem 0.95rem',
                borderRadius: '999px',
                background: isSelected ? `${pCol}16` : 'var(--surface-raised)',
                border: `1.5px solid ${isSelected ? pCol : 'var(--border-subtle)'}`,
                boxShadow: isSelected ? `0 0 12px ${pCol}33` : 'none',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.18s ease',
                flexShrink: 0,
              }}
            >
              {/* Glyph */}
              <PlanetGlyph planet={p} size={15} color={isSelected ? pCol : 'var(--text-muted)'} />

              {/* Name */}
              <span style={{ fontSize: '0.84rem', fontWeight: isSelected ? 700 : 500, color: isSelected ? pCol : 'var(--text-primary)' }}>
                {formatPlanet(p)}
              </span>

              {/* Balance Dot */}
              <span
                title={getDotTitle(itemAnalysis.overallBalance)}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: dotCol,
                  boxShadow: `0 0 6px ${dotCol}88`,
                }}
              />
            </button>
          );
        })}
      </div>

      {/* ─── Active Planet Header Card ───────────────────────────────────── */}
      {activeAnalysis && (
        <div
          className="card"
          style={{
            background: 'var(--surface-raised)',
            border: `1.5px solid ${col}44`,
            borderRadius: 'var(--radius-md)',
            padding: '1.4rem',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.25rem', marginBottom: '1.2rem' }}>
            {/* Left: Avatar & Identity */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: '50%',
                  background: `${col}1a`,
                  border: `2px solid ${col}`,
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '2rem',
                  color: col,
                  flexShrink: 0,
                  boxShadow: `0 0 20px ${col}33`,
                }}
              >
                <PlanetGlyph planet={selectedPlanet} size={32} color={col} />
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: col }}>
                    {formatPlanet(selectedPlanet)}
                  </h3>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                    ({meta.english} / {meta.sanskrit})
                  </span>

                  {/* Status Badges */}
                  <span
                    style={{
                      background: activeAnalysis.overallBalance === 'Benefic' ? '#10b98122' : activeAnalysis.overallBalance === 'Challenged' ? '#ef444422' : '#f59e0b22',
                      color: activeAnalysis.overallBalance === 'Benefic' ? '#10b981' : activeAnalysis.overallBalance === 'Challenged' ? '#ef4444' : '#f59e0b',
                      border: `1px solid ${getDotColor(activeAnalysis.overallBalance)}55`,
                      borderRadius: 'var(--radius-xs)',
                      padding: '0.2rem 0.6rem',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                    }}
                  >
                    {activeAnalysis.overallBalanceLabel}
                  </span>

                  {/* Functional Role Badge */}
                  <span
                    className={`badge ${
                      activeAnalysis.functionalRole === 'Yogakaraka'
                        ? 'badge-gold'
                        : activeAnalysis.functionalRole === 'Benefic'
                        ? 'badge-teal'
                        : activeAnalysis.functionalRole === 'Malefic'
                        ? 'badge-crimson'
                        : 'badge-neutral'
                    }`}
                    style={{ fontSize: '0.74rem' }}
                  >
                    {activeAnalysis.functionalRoleDisplay}
                  </span>

                  {/* Condition Badges */}
                  {activeAnalysis.hasNeechaBhanga && (
                    <span className="badge badge-gold" style={{ fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Award size={12} /> {language === 'mr' ? 'नीचभंग राजयोग' : 'Neecha Bhanga'}
                    </span>
                  )}
                  {activeAnalysis.isRetrograde && (
                    <span className="badge badge-violet" style={{ fontSize: '0.74rem' }}>
                      ℞ {language === 'mr' ? 'वक्री' : 'Retrograde'}
                    </span>
                  )}
                  {activeAnalysis.isCombust && (
                    <span className="badge badge-crimson" style={{ fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Flame size={12} /> {language === 'mr' ? 'अस्त' : 'Combust'}
                    </span>
                  )}
                </div>

                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
                  <b>{formatSign(activeAnalysis.sign)}</b> · {language === 'mr' ? 'भाव' : 'House'} {activeAnalysis.house} · {activeAnalysis.degreeStr}
                </div>
              </div>
            </div>

            {/* Right: Strength Score Bar */}
            <div style={{ minWidth: 200, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <span>{language === 'mr' ? 'एकूण ग्रह बळ' : 'Composite Strength'}</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {activeAnalysis.strengthScore}/100 ({activeAnalysis.strengthLevel})
                </span>
              </div>
              <div style={{ height: 7, borderRadius: 4, background: 'var(--surface-overlay)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${activeAnalysis.strengthScore}%`,
                    height: '100%',
                    borderRadius: 4,
                    background: activeAnalysis.strengthScore >= 60 ? '#10b981' : activeAnalysis.strengthScore >= 35 ? '#f59e0b' : '#ef4444',
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.75rem',
              background: 'var(--surface-overlay)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.85rem 1rem',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {language === 'mr' ? 'रास व भाव' : 'Zodiac & House'}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
                {formatSign(activeAnalysis.sign)} · {language === 'mr' ? `${activeAnalysis.house} वा भाव` : `House ${activeAnalysis.house}`}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {language === 'mr' ? 'अवस्था / प्रतिष्ठा' : 'Dignity'}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
                {activeAnalysis.dignityDisplay}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {language === 'mr' ? 'भावांचे अधिपत्य' : 'Houses Ruled'}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
                {activeAnalysis.housesOwned.length > 0
                  ? activeAnalysis.housesOwned.map((h) => (language === 'mr' ? `भाव ${h}` : `H${h}`)).join(', ')
                  : (language === 'mr' ? 'कोणतेही नाही' : 'None (Shadow Node)')}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {language === 'mr' ? 'पडणारी दृष्टी' : 'Outgoing Drishti'}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
                {activeAnalysis.outgoingAspects.length > 0
                  ? activeAnalysis.outgoingAspects.map((a) => `H${a.house}`).join(', ')
                  : (language === 'mr' ? 'दृष्टी नाही' : 'No aspects cast')}
              </div>
            </div>
          </div>

          {/* Narrative Summary */}
          <p style={{ margin: '0.85rem 0 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {activeAnalysis.summary}
          </p>
        </div>
      )}

      {/* ─── Mobile Segmented Toggle (< 768px) ───────────────────────────── */}
      {activeAnalysis && (
        <div className="mobile-segmented-toggle" role="tablist" aria-label="Benefic vs Malefic Toggle">
          <button
            type="button"
            role="tab"
            aria-selected={mobileColumnTab === 'supports'}
            onClick={() => setMobileColumnTab('supports')}
            className={`segmented-toggle-btn ${mobileColumnTab === 'supports' ? 'active-supports' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
          >
            <Sparkles size={14} color="#10b981" />
            <span>{language === 'mr' ? `अनुकूल प्रभाव (${activeAnalysis.beneficEffects.length})` : `Where It Supports (${activeAnalysis.beneficEffects.length})`}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileColumnTab === 'caution'}
            onClick={() => setMobileColumnTab('caution')}
            className={`segmented-toggle-btn ${mobileColumnTab === 'caution' ? 'active-caution' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
          >
            <AlertTriangle size={14} color="#ef4444" />
            <span>{language === 'mr' ? `सावधगिरी क्षेत्रे (${activeAnalysis.maleficEffects.length})` : `Caution Areas (${activeAnalysis.maleficEffects.length})`}</span>
          </button>
        </div>
      )}

      {/* ─── Two-Column Benefic vs. Malefic Breakdown ─────────────────────── */}
      {activeAnalysis && (
        <div
          className={`planet-balance-columns show-${mobileColumnTab}`}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '1.25rem',
            alignItems: 'start',
          }}
        >
          {/* ─── LEFT COLUMN: Where Planet Helps You (Benefic Effects) ──── */}
          <div
            className="card balance-column balance-column--supports"
            style={{
              padding: '1.25rem',
              borderRadius: 'var(--radius-md)',
              borderTop: '3.5px solid #10b981',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={18} color="#10b981" />
                <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#10b981' }}>
                  {language === 'mr'
                    ? `${formatPlanet(selectedPlanet)} चे शुभ व अनुकूल प्रभाव`
                    : `Where ${formatPlanet(selectedPlanet)} Helps You (Benefic Effects)`}
                </h4>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
                {language === 'mr'
                  ? 'या ग्रहामुळे तुमच्या जीवनात वाढ, यश व संरक्षण मिळणारी क्षेत्रे'
                  : 'Specific life sectors where this Graha brings growth, resilience, and opportunities'}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {activeAnalysis.beneficEffects.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    background: 'var(--surface-overlay)',
                    border: '1px solid var(--border-subtle)',
                    borderLeft: '3.5px solid #10b981',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                    {item.area}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {item.effect}
                  </div>
                  <div
                    style={{
                      marginTop: '0.55rem',
                      fontSize: '0.73rem',
                      color: '#6B5335',
                      background: 'rgba(184, 155, 114, 0.12)',
                      padding: '0.25rem 0.55rem',
                      borderRadius: 'var(--radius-xs)',
                      display: 'inline-block',
                      fontWeight: 600,
                    }}
                  >
                    {language === 'mr' ? 'कुंडलीतील कारण: ' : 'Chart Reason: '}
                    {item.astrologicalReason}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ─── RIGHT COLUMN: Where Planet Challenges You (Malefic Effects) ── */}
          <div
            className="card balance-column balance-column--caution"
            style={{
              padding: '1.25rem',
              borderRadius: 'var(--radius-md)',
              borderTop: '3.5px solid #ef4444',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={18} color="#ef4444" />
                <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#ef4444' }}>
                  {language === 'mr'
                    ? `${formatPlanet(selectedPlanet)} चे आव्हानात्मक पैलू`
                    : `Where ${formatPlanet(selectedPlanet)} Challenges You (Friction Areas)`}
                </h4>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
                {language === 'mr'
                  ? 'या ग्रहाच्या प्रभावामुळे संयम, शिस्त व सावधगिरी बाळगण्याची क्षेत्रे'
                  : 'Specific life sectors requiring patience, discipline, and conscious management'}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {activeAnalysis.maleficEffects.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    background: 'var(--surface-overlay)',
                    border: '1px solid var(--border-subtle)',
                    borderLeft: '3.5px solid #ef4444',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                    {item.area}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {item.effect}
                  </div>
                  <div
                    style={{
                      marginTop: '0.55rem',
                      fontSize: '0.73rem',
                      color: '#6B5335',
                      background: 'rgba(184, 155, 114, 0.12)',
                      padding: '0.25rem 0.55rem',
                      borderRadius: 'var(--radius-xs)',
                      display: 'inline-block',
                      fontWeight: 600,
                    }}
                  >
                    {language === 'mr' ? 'कुंडलीतील कारण: ' : 'Chart Reason: '}
                    {item.astrologicalReason}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── Incoming Drishti & Conjunctions Panel ───────────────────────── */}
      {activeAnalysis && (
        <div
          className="card"
          style={{
            padding: '1.3rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-raised)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ marginBottom: '1rem' }}>
            <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Eye size={18} color="var(--brand-400)" />
              <span>
                {language === 'mr'
                  ? `${formatPlanet(selectedPlanet)} वर पडणारा बाह्य प्रभाव (युती व दृष्टी)`
                  : `Incoming Influences & Planetary Drishti on ${formatPlanet(selectedPlanet)}`}
              </span>
            </h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
              {language === 'mr'
                ? `भाव ${activeAnalysis.house} मध्ये उपस्थित असलेले किंवा या भावावर शास्त्रीय पराशरी दृष्टी टाकणारे ग्रह`
                : `Planets conjoined in House ${activeAnalysis.house} or casting classical Parashari aspects onto ${formatPlanet(selectedPlanet)}`}
            </p>
          </div>

          {activeAnalysis.incomingInfluences.length === 0 ? (
            <div
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--surface-overlay)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.84rem',
                color: 'var(--text-muted)',
                lineHeight: 1.5,
              }}
            >
              {language === 'mr'
                ? `कोणताही बाह्य अडथळा किंवा दृष्टी नाही — ${formatPlanet(selectedPlanet)} ग्रह ${activeAnalysis.house} व्या भावात स्वतंत्रपणे कार्य करत असून इतर ग्रहांचा थेट प्रभाव नाही.`
                : `No direct conjunctions or aspecting Grahas — ${formatPlanet(selectedPlanet)} operates with independent autonomy in House ${activeAnalysis.house}, free from direct cross-planetary interference.`}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '0.85rem',
              }}
            >
              {activeAnalysis.incomingInfluences.map((inf, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--surface-overlay)',
                    border: `1px solid ${inf.isSupportive ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.4rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                      {inf.effectTitle}
                    </span>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '0.15rem 0.5rem',
                        borderRadius: 'var(--radius-xs)',
                        background: inf.isSupportive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        color: inf.isSupportive ? '#10b981' : '#ef4444',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}
                    >
                      {inf.isSupportive ? (
                        <>
                          <Check size={11} />
                          <span>{language === 'mr' ? 'शुभ प्रभाव' : 'Supportive'}</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle size={11} />
                          <span>{language === 'mr' ? 'दबाव / आव्हान' : 'Restrictive / Pressure'}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.81rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {inf.description}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
