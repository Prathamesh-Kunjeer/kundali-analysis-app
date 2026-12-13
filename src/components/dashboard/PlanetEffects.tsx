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
  const { language, formatPlanet, formatSign } = useLanguage();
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
  const isMr = language === 'mr';

  const getDotColor = (balance: 'Benefic' | 'Mixed' | 'Challenged') => {
    if (balance === 'Benefic') return 'var(--semantic-supportive-fg)';
    if (balance === 'Challenged') return 'var(--semantic-challenging-fg)';
    return 'var(--semantic-neutral-fg)';
  };

  const getDotTitle = (balance: 'Benefic' | 'Mixed' | 'Challenged') => {
    if (isMr) {
      if (balance === 'Benefic') return 'शुभ फलदायी';
      if (balance === 'Challenged') return 'आव्हानात्मक';
      return 'मिश्र';
    }
    if (balance === 'Benefic') return 'Supportive / Benefic';
    if (balance === 'Challenged') return 'Challenged / Friction';
    return 'Mixed Balance';
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* ─── Consolidated Header + Flush 9-Planet Matrix ──────────────────── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px 16px',
            padding: '16px 20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Orbit size={16} strokeWidth={1.75} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              {isMr ? '९ ग्रह: शुभ विरुद्ध आव्हानात्मक परीक्षण' : '9 Grahas — Planet Deep Dive'}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--semantic-supportive-fg)' }} />
              {isMr ? 'शुभ' : 'Benefic'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--semantic-neutral-fg)' }} />
              {isMr ? 'मिश्र' : 'Mixed'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--semantic-challenging-fg)' }} />
              {isMr ? 'आव्हानात्मक' : 'Challenged'}
            </span>
          </div>
        </div>

        <div
          className="planet-guide-strip planet-guide-strip--flush"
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
                className={`planet-guide-cell ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setSelectedPlanet(p)}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <PlanetGlyph planet={p} size={14} color={isSelected ? pCol : 'var(--text-muted)'} />
                  <span
                    title={getDotTitle(itemAnalysis.overallBalance)}
                    style={{ width: 6, height: 6, borderRadius: '50%', background: dotCol }}
                  />
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: isSelected ? 700 : 600, color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                  {formatPlanet(p)}
                </span>
                <span className="font-mono" style={{ fontSize: '0.64rem', color: 'var(--text-muted)' }}>
                  {isMr ? `भा${itemAnalysis.house}` : `H${itemAnalysis.house}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Active Planet Identity & Flush Metrics Strip ─────────────────── */}
      {activeAnalysis && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ minWidth: 0, flex: '1 1 280px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <PlanetGlyph planet={selectedPlanet} size={22} color={col} />
                  <h3 style={{ margin: 0, fontSize: '1.16rem', fontWeight: 700, color: col }}>
                    {formatPlanet(selectedPlanet)}
                  </h3>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                    ({meta.english} / {meta.sanskrit})
                  </span>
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
                  {activeAnalysis.hasNeechaBhanga && (
                    <span className="badge badge-gold">
                      <Award size={11} strokeWidth={1.75} /> {isMr ? 'नीचभंग राजयोग' : 'Neecha Bhanga'}
                    </span>
                  )}
                  {activeAnalysis.isRetrograde && (
                    <span className="badge badge-violet">
                      ℞ {isMr ? 'वक्री' : 'Retrograde'}
                    </span>
                  )}
                  {activeAnalysis.isCombust && (
                    <span className="badge badge-crimson">
                      <Flame size={11} strokeWidth={1.75} /> {isMr ? 'अस्त' : 'Combust'}
                    </span>
                  )}
                </div>

                <div className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                  {formatSign(activeAnalysis.sign)} · {isMr ? 'भाव' : 'H'}{activeAnalysis.house} · {activeAnalysis.degreeStr}
                </div>
              </div>

              {/* Strength Score Bar */}
              <div style={{ minWidth: 210, flex: '0 1 240px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  <span>{isMr ? 'एकूण ग्रह बळ' : 'Composite Strength'}</span>
                  <span className="font-mono" style={{ fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                    {activeAnalysis.strengthScore}/100 ({activeAnalysis.strengthLevel})
                  </span>
                </div>
                <div className="strength-bar" style={{ height: 4, marginTop: 0 }}>
                  <div
                    className="strength-fill"
                    style={{
                      width: `${activeAnalysis.strengthScore}%`,
                      background: activeAnalysis.strengthScore >= 60 ? 'var(--semantic-supportive-fg)' : activeAnalysis.strengthScore >= 35 ? 'var(--accent-fg)' : 'var(--semantic-challenging-fg)',
                    }}
                  />
                </div>
              </div>
            </div>

            <p style={{ margin: '12px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {activeAnalysis.summary}
            </p>
          </div>

          {/* Flush 4-Column Hairline Metrics Strip */}
          <div className="kpi-strip kpi-strip--flush">
            <div className="kpi-cell">
              <div className="kpi-label">{isMr ? 'रास व भाव' : 'Zodiac & House'}</div>
              <div className="kpi-value" style={{ fontSize: '0.9rem' }}>
                {formatSign(activeAnalysis.sign)} · {isMr ? `भाव ${activeAnalysis.house}` : `H${activeAnalysis.house}`}
              </div>
            </div>

            <div className="kpi-cell">
              <div className="kpi-label">{isMr ? 'अवस्था / प्रतिष्ठा' : 'Dignity'}</div>
              <div className="kpi-value" style={{ fontSize: '0.9rem' }}>
                {activeAnalysis.dignityDisplay}
              </div>
            </div>

            <div className="kpi-cell">
              <div className="kpi-label">{isMr ? 'भावांचे अधिपत्य' : 'Houses Ruled'}</div>
              <div className="kpi-value font-mono" style={{ fontSize: '0.9rem' }}>
                {activeAnalysis.housesOwned.length > 0
                  ? activeAnalysis.housesOwned.map((h) => (isMr ? `भाव ${h}` : `H${h}`)).join(', ')
                  : (isMr ? 'कोणतेही नाही' : 'None')}
              </div>
            </div>

            <div className="kpi-cell">
              <div className="kpi-label">{isMr ? 'पडणारी दृष्टी' : 'Outgoing Drishti'}</div>
              <div className="kpi-value font-mono" style={{ fontSize: '0.9rem' }}>
                {activeAnalysis.outgoingAspects.length > 0
                  ? activeAnalysis.outgoingAspects.map((a) => `H${a.house}`).join(', ')
                  : (isMr ? 'दृष्टी नाही' : 'None')}
              </div>
            </div>
          </div>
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
            <CheckCircle2 size={14} strokeWidth={1.75} color="var(--semantic-supportive-fg)" />
            <span>{isMr ? `अनुकूल (${activeAnalysis.beneficEffects.length})` : `Supports (${activeAnalysis.beneficEffects.length})`}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileColumnTab === 'caution'}
            onClick={() => setMobileColumnTab('caution')}
            className={`segmented-toggle-btn ${mobileColumnTab === 'caution' ? 'active-caution' : ''}`}
          >
            <AlertTriangle size={14} strokeWidth={1.75} color="var(--semantic-challenging-fg)" />
            <span>{isMr ? `सावधगिरी (${activeAnalysis.maleficEffects.length})` : `Challenges (${activeAnalysis.maleficEffects.length})`}</span>
          </button>
        </div>
      )}

      {/* ─── Two-Column Benefic vs. Malefic Hairline Lists ────────────────── */}
      {activeAnalysis && (
        <div
          className={`planet-balance-columns show-${mobileColumnTab}`}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '16px',
            alignItems: 'start',
          }}
        >
          {/* LEFT COLUMN: Supportive */}
          <div className="card balance-column balance-column--supports">
            <div className="card-header" style={{ marginBottom: '4px' }}>
              <h4 className="card-title" style={{ margin: 0, color: 'var(--semantic-supportive-fg)' }}>
                <CheckCircle2 size={15} strokeWidth={1.75} />
                <span>
                  {isMr
                    ? `${formatPlanet(selectedPlanet)} चे शुभ प्रभाव`
                    : `Where ${formatPlanet(selectedPlanet)} Supports You`}
                </span>
              </h4>
              <span className="font-mono text-xs text-muted">{activeAnalysis.beneficEffects.length}</span>
            </div>

            <div className="obs-list">
              {activeAnalysis.beneficEffects.map((item, idx) => (
                <div key={idx} className="obs-row">
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {item.area}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
                    {item.effect}
                  </p>
                  <div className="reason-tag">
                    <strong>{isMr ? 'कारण: ' : 'Chart Reason: '}</strong>
                    {item.astrologicalReason}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN: Challenges */}
          <div className="card balance-column balance-column--caution">
            <div className="card-header" style={{ marginBottom: '4px' }}>
              <h4 className="card-title" style={{ margin: 0, color: 'var(--semantic-challenging-fg)' }}>
                <AlertTriangle size={15} strokeWidth={1.75} />
                <span>
                  {isMr
                    ? `${formatPlanet(selectedPlanet)} चे आव्हानात्मक पैलू`
                    : `Where ${formatPlanet(selectedPlanet)} Challenges You`}
                </span>
              </h4>
              <span className="font-mono text-xs text-muted">{activeAnalysis.maleficEffects.length}</span>
            </div>

            <div className="obs-list">
              {activeAnalysis.maleficEffects.map((item, idx) => (
                <div key={idx} className="obs-row">
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {item.area}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
                    {item.effect}
                  </p>
                  <div className="reason-tag">
                    <strong>{isMr ? 'कारण: ' : 'Chart Reason: '}</strong>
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
          <div className="card-header" style={{ marginBottom: '4px' }}>
            <h4 className="card-title" style={{ margin: 0 }}>
              <Eye size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span>
                {isMr
                  ? `${formatPlanet(selectedPlanet)} वर पडणारा बाह्य प्रभाव (युती व दृष्टी)`
                  : `Incoming Influences & Drishti on ${formatPlanet(selectedPlanet)}`}
              </span>
            </h4>
            <span className="font-mono text-xs text-muted">
              {isMr ? `भाव ${activeAnalysis.house}` : `H${activeAnalysis.house}`}
            </span>
          </div>

          {activeAnalysis.incomingInfluences.length === 0 ? (
            <p style={{ margin: '10px 0 0', color: 'var(--text-muted)', fontSize: '0.84rem', lineHeight: 1.58 }}>
              {isMr
                ? `कोणताही बाह्य अडथळा किंवा दृष्टी नाही — ${formatPlanet(selectedPlanet)} ग्रह ${activeAnalysis.house} व्या भावात स्वतंत्रपणे कार्य करत आहे.`
                : `No direct conjunctions or aspecting Grahas — ${formatPlanet(selectedPlanet)} operates autonomously in House ${activeAnalysis.house}.`}
            </p>
          ) : (
            <div className="obs-list">
              {activeAnalysis.incomingInfluences.map((inf, idx) => (
                <div key={idx} className="obs-row">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      {inf.effectTitle}
                    </span>
                    <span className={`badge ${inf.isSupportive ? 'badge-supportive' : 'badge-challenging'}`}>
                      {inf.isSupportive ? (
                        <>
                          <Check size={11} strokeWidth={1.75} />
                          <span>{isMr ? 'शुभ प्रभाव' : 'Supportive'}</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle size={11} strokeWidth={1.75} />
                          <span>{isMr ? 'दबाव / आव्हान' : 'Pressure'}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
                    {inf.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
