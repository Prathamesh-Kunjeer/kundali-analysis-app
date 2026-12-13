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
  AlertTriangle,
  Eye,
  Check,
  CheckCircle2,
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
    if (balance === 'Benefic') return 'var(--semantic-supportive-fg)';
    if (balance === 'Challenged') return 'var(--semantic-challenging-fg)';
    return 'var(--semantic-neutral-fg)';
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
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--semantic-supportive-fg)', display: 'inline-block' }} />
              {language === 'mr' ? 'शुभ' : 'Benefic'}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--semantic-neutral-fg)', display: 'inline-block' }} />
              {language === 'mr' ? 'मिश्र' : 'Mixed'}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--semantic-challenging-fg)', display: 'inline-block' }} />
              {language === 'mr' ? 'आव्हानात्मक' : 'Challenged'}
            </span>
          </div>
        </div>
      </div>

      {/* ─── Horizontal 9-Planet Selector Bar ──────────────────────────── */}
      <div
        className="planet-selector-rail"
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
              type="button"
              key={p}
              role="tab"
              aria-selected={isSelected}
              className={`planet-selector-tab ${isSelected ? 'active' : ''}`}
              style={isSelected ? { borderColor: pCol, color: pCol } : undefined}
              onClick={(e) => {
                setSelectedPlanet(p);
                (e.currentTarget as HTMLElement).scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
              }}
            >
              <PlanetGlyph planet={p} size={15} color={isSelected ? pCol : 'var(--text-muted)'} />
              <span>{formatPlanet(p)}</span>
              <span
                title={getDotTitle(itemAnalysis.overallBalance)}
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: dotCol,
                }}
              />
            </button>
          );
        })}
      </div>

      {/* ─── Active Planet Header Card ───────────────────────────────────── */}
      {activeAnalysis && (
        <div className="card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.25rem', marginBottom: '1.15rem' }}>
            {/* Left: Avatar & Identity */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--surface-overlay)',
                  border: '1px solid var(--border-subtle)',
                  display: 'grid',
                  placeItems: 'center',
                  color: col,
                  flexShrink: 0,
                }}
              >
                <PlanetGlyph planet={selectedPlanet} size={26} color={col} />
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: col }}>
                    {formatPlanet(selectedPlanet)}
                  </h3>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                    ({meta.english} / {meta.sanskrit})
                  </span>

                  {/* Status Badge */}
                  <span
                    className={`badge ${
                      activeAnalysis.overallBalance === 'Benefic'
                        ? 'badge-supportive'
                        : activeAnalysis.overallBalance === 'Challenged'
                        ? 'badge-challenging'
                        : 'badge-neutral'
                    }`}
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
                        : 'badge-subtle'
                    }`}
                  >
                    {activeAnalysis.functionalRoleDisplay}
                  </span>

                  {/* Condition Badges */}
                  {activeAnalysis.hasNeechaBhanga && (
                    <span className="badge badge-gold">
                      <Award size={12} /> {language === 'mr' ? 'नीचभंग राजयोग' : 'Neecha Bhanga'}
                    </span>
                  )}
                  {activeAnalysis.isRetrograde && (
                    <span className="badge badge-violet">
                      ℞ {language === 'mr' ? 'वक्री' : 'Retrograde'}
                    </span>
                  )}
                  {activeAnalysis.isCombust && (
                    <span className="badge badge-crimson">
                      <Flame size={12} /> {language === 'mr' ? 'अस्त' : 'Combust'}
                    </span>
                  )}
                </div>

                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
                  <b>{formatSign(activeAnalysis.sign)}</b> · {language === 'mr' ? 'भाव' : 'House'} {activeAnalysis.house} · <span className="font-mono">{activeAnalysis.degreeStr}</span>
                </div>
              </div>
            </div>

            {/* Right: Strength Score Bar */}
            <div style={{ minWidth: 230, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.75rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <span>{language === 'mr' ? 'एकूण ग्रह बळ' : 'Composite Strength'}</span>
                <span className="font-mono" style={{ fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                  {activeAnalysis.strengthScore}/100 ({activeAnalysis.strengthLevel})
                </span>
              </div>
              <div className="strength-bar" style={{ height: 6, marginTop: 0 }}>
                <div
                  className="strength-fill"
                  style={{
                    width: `${activeAnalysis.strengthScore}%`,
                    background: activeAnalysis.strengthScore >= 60 ? 'var(--semantic-supportive-fg)' : activeAnalysis.strengthScore >= 35 ? 'var(--semantic-neutral-fg)' : 'var(--semantic-challenging-fg)',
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
          >
            <CheckCircle2 size={14} color="var(--semantic-supportive-fg)" />
            <span>{language === 'mr' ? `अनुकूल प्रभाव (${activeAnalysis.beneficEffects.length})` : `Where It Supports (${activeAnalysis.beneficEffects.length})`}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileColumnTab === 'caution'}
            onClick={() => setMobileColumnTab('caution')}
            className={`segmented-toggle-btn ${mobileColumnTab === 'caution' ? 'active-caution' : ''}`}
          >
            <AlertTriangle size={14} color="var(--semantic-challenging-fg)" />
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
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '1.25rem',
            alignItems: 'start',
          }}
        >
          {/* ─── LEFT COLUMN: Where Planet Helps You (Benefic Effects) ──── */}
          <div className="card balance-column balance-column--supports" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-hairline)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={17} color="var(--semantic-supportive-fg)" />
                <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: 'var(--semantic-supportive-fg)' }}>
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {activeAnalysis.beneficEffects.map((item, idx) => (
                <div key={idx} className="balance-effect-item">
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                    {item.area}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {item.effect}
                  </div>
                  <div className="reason-tag">
                    <strong>{language === 'mr' ? 'कुंडलीतील कारण: ' : 'Chart Reason: '}</strong>
                    {item.astrologicalReason}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ─── RIGHT COLUMN: Where Planet Challenges You (Malefic Effects) ── */}
          <div className="card balance-column balance-column--caution" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-hairline)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={17} color="var(--semantic-challenging-fg)" />
                <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: 'var(--semantic-challenging-fg)' }}>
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {activeAnalysis.maleficEffects.map((item, idx) => (
                <div key={idx} className="balance-effect-item">
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                    {item.area}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {item.effect}
                  </div>
                  <div className="reason-tag">
                    <strong>{language === 'mr' ? 'कुंडलीतील कारण: ' : 'Chart Reason: '}</strong>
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
        <div className="card">
          <div style={{ marginBottom: '1rem' }}>
            <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Eye size={17} color="var(--brand-400)" />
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
            <div className="balance-effect-item" style={{ color: 'var(--text-muted)', fontSize: '0.84rem', lineHeight: 1.55 }}>
              {language === 'mr'
                ? `कोणताही बाह्य अडथळा किंवा दृष्टी नाही — ${formatPlanet(selectedPlanet)} ग्रह ${activeAnalysis.house} व्या भावात स्वतंत्रपणे कार्य करत असून इतर ग्रहांचा थेट प्रभाव नाही.`
                : `No direct conjunctions or aspecting Grahas — ${formatPlanet(selectedPlanet)} operates with independent autonomy in House ${activeAnalysis.house}, free from direct cross-planetary interference.`}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
              {activeAnalysis.incomingInfluences.map((inf, idx) => (
                <div key={idx} className="balance-effect-item">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                      {inf.effectTitle}
                    </span>
                    <span className={`badge ${inf.isSupportive ? 'badge-supportive' : 'badge-challenging'}`}>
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
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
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
