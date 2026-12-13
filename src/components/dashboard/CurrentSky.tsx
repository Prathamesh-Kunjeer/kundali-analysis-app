import React, { useState, useMemo, useCallback } from 'react';
import type { KundaliChart } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import { useLanguage } from '../../context/LanguageContext';
import {
  analyzeTransitBalance,
  getLiveTransitChart,
  ALL_NINE_PLANETS,
  MAJOR_PLANETS,
  FAST_PLANETS,
  type PlanetName,
  type TransitBalanceAnalysis,
} from '../../core/transitDeepDive';
import { usePlanetColors } from '../../utils/planetColors';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';
import {
  Globe,
  RefreshCw,
  Moon,
  Compass,
  Hourglass,
  Gauge,
  AlertTriangle,
  Eye,
  Check,
  CheckCircle2,
  Table,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

interface Props {
  chart: KundaliChart;
}

export default function CurrentSky({ chart }: Props) {
  const { language, formatPlanet, formatSign } = useLanguage();
  const PC = usePlanetColors();
  const isMr = language === 'mr';

  const [transitDate, setTransitDate] = useState<Date>(() => new Date());
  const [refreshCount, setRefreshCount] = useState(0);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetName>('Saturn');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'MAJOR' | 'FAST'>('ALL');
  const [showFullTable, setShowFullTable] = useState(false);
  const [mobileColumnTab, setMobileColumnTab] = useState<'supports' | 'caution'>('supports');

  const transitChart = useMemo(() => {
    return getLiveTransitChart(chart, transitDate);
  }, [chart, transitDate]);

  const refresh = useCallback(() => {
    setTransitDate(new Date());
    setRefreshCount(c => c + 1);
  }, []);

  const transitAnalyses = useMemo(() => {
    const map: Partial<Record<PlanetName, TransitBalanceAnalysis>> = {};
    for (const p of ALL_NINE_PLANETS) {
      map[p] = analyzeTransitBalance(p, chart, transitChart, isMr ? 'mr' : 'en');
    }
    return map as Record<PlanetName, TransitBalanceAnalysis>;
  }, [chart, transitChart, isMr]);

  const activeAnalysis = transitAnalyses[selectedPlanet];
  const meta = PLANET_LABELS[selectedPlanet];
  const col = PC[selectedPlanet];

  const getDotColor = (verdict: 'Favorable' | 'Mixed' | 'Challenging') => {
    if (verdict === 'Favorable') return 'var(--semantic-supportive-fg)';
    if (verdict === 'Challenging') return 'var(--semantic-challenging-fg)';
    return 'var(--semantic-neutral-fg)';
  };

  const getDotTitle = (verdict: 'Favorable' | 'Mixed' | 'Challenging') => {
    if (isMr) {
      if (verdict === 'Favorable') return 'शुभ व अनुकूल गोचर';
      if (verdict === 'Challenging') return 'सावधगिरीचे गोचर';
      return 'मिश्र गोचर';
    }
    if (verdict === 'Favorable') return 'Favorable Transit';
    if (verdict === 'Challenging') return 'Challenging / Caution Transit';
    return 'Mixed Transit';
  };

  const timeStr = transitDate.toLocaleTimeString(isMr ? 'mr-IN' : 'en-IN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const dateStr = transitDate.toLocaleDateString(isMr ? 'mr-IN' : 'en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  const retroPlanets = useMemo(() => {
    return ALL_NINE_PLANETS.filter(p => transitAnalyses[p]?.isRetrograde);
  }, [transitAnalyses]);

  const saturnAnalysis = transitAnalyses['Saturn'];
  const sadeSatiLabel = useMemo(() => {
    if (saturnAnalysis?.sadeSatiStatus?.isSadeSati) {
      return saturnAnalysis.sadeSatiStatus.title;
    }
    if (saturnAnalysis?.dhaiyaStatus?.isDhaiya) {
      return saturnAnalysis.dhaiyaStatus.title;
    }
    return isMr ? 'साडेसाती नाही' : 'No Active Sade Sati';
  }, [saturnAnalysis, isMr]);

  const displayedPlanets = useMemo(() => {
    if (tierFilter === 'MAJOR') return MAJOR_PLANETS;
    if (tierFilter === 'FAST') return FAST_PLANETS;
    return ALL_NINE_PLANETS;
  }, [tierFilter]);

  const stripModifier =
    tierFilter === 'MAJOR'
      ? 'planet-guide-strip--4'
      : tierFilter === 'FAST'
      ? 'planet-guide-strip--5'
      : '';

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* ─── Consolidated Celestial Header + Flush 4-Col KPI Strip ────────── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px 16px',
            padding: '16px 20px',
          }}
        >
          <div style={{ minWidth: 0, flex: '1 1 280px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Globe size={16} strokeWidth={1.75} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                {isMr ? 'थेट गोचर (वर्तमान आकाश)' : 'Live Transit (Current Sky)'}
              </h2>
            </div>

            <div aria-live="polite" className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              {dateStr} · {timeStr} · Lahiri {transitChart.ayanamsha.toFixed(3)}°
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '6px', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Moon size={12} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                <span>{isMr ? 'जन्म चंद्र: ' : 'Natal Moon: '}</span>
                <strong style={{ color: 'var(--text-primary)' }}>{formatSign(chart.planets.Moon.sign)}</strong>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Compass size={12} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                <span>{isMr ? 'जन्म लग्न: ' : 'Natal Lagna: '}</span>
                <strong style={{ color: 'var(--text-primary)' }}>{formatSign(chart.lagnaSign)}</strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={refresh}
            style={{ fontSize: '0.82rem', minHeight: 36, padding: '6px 14px', flexShrink: 0 }}
          >
            <RefreshCw key={refreshCount} size={13} strokeWidth={1.75} className={refreshCount > 0 ? 'icon-spin' : undefined} />
            <span>{isMr ? 'ताजे करा' : 'Refresh Sky'}</span>
          </button>
        </div>

        <div className="kpi-strip kpi-strip--flush">
          <div className="kpi-cell">
            <div className="kpi-label">{isMr ? 'शनी गोचर प्रभाव' : 'Saturn Cycle'}</div>
            <div
              className="kpi-value"
              style={{
                fontSize: '0.9rem',
                color: saturnAnalysis?.sadeSatiStatus?.isSadeSati || saturnAnalysis?.dhaiyaStatus?.isDhaiya ? 'var(--semantic-challenging-fg)' : 'var(--semantic-supportive-fg)',
              }}
            >
              {sadeSatiLabel}
            </div>
          </div>

          <div className="kpi-cell">
            <div className="kpi-label">{isMr ? 'वक्री ग्रह' : 'Retrograde'}</div>
            <div className="kpi-value" style={{ fontSize: '0.9rem' }}>
              {retroPlanets.length > 0
                ? `${retroPlanets.length} (${retroPlanets.map(p => formatPlanet(p)).join(', ')})`
                : (isMr ? 'सर्व मार्गी' : 'All Direct')}
            </div>
          </div>

          <div className="kpi-cell">
            <div className="kpi-label">{isMr ? 'दीर्घकालीन महागोचर' : 'Major Cycles'}</div>
            <div className="kpi-value font-mono" style={{ fontSize: '0.9rem', color: 'var(--accent-fg)' }}>
              4 {isMr ? '(शनी, गुरू, राहू, केतू)' : '(Sa, Ju, Ra, Ke)'}
            </div>
          </div>

          <div className="kpi-cell">
            <div className="kpi-label">{isMr ? 'एकूण गोचर ग्रह' : 'Tracked'}</div>
            <div className="kpi-value font-mono" style={{ fontSize: '0.9rem' }}>
              9 {isMr ? 'नवग्रह' : 'Grahas'}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Speed Tier Switcher + Flush Planet Selector Matrix ────────────── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px 14px',
            padding: '12px 16px',
          }}
        >
          <div className="segmented-control" role="group" aria-label="Transit speed filter">
            <button
              type="button"
              aria-pressed={tierFilter === 'ALL'}
              onClick={() => setTierFilter('ALL')}
              className={`segmented-btn ${tierFilter === 'ALL' ? 'active' : ''}`}
            >
              <span className="desktop-tier-label">{isMr ? 'सर्व ९ ग्रह' : 'All 9 Grahas'}</span>
              <span className="mobile-tier-label">{isMr ? 'सर्व (९)' : 'All (9)'}</span>
            </button>
            <button
              type="button"
              aria-pressed={tierFilter === 'MAJOR'}
              onClick={() => setTierFilter('MAJOR')}
              className={`segmented-btn ${tierFilter === 'MAJOR' ? 'active' : ''}`}
            >
              <Hourglass size={12} strokeWidth={1.75} />
              <span className="desktop-tier-label">{isMr ? 'महागोचर (४)' : 'Major Cycles (4)'}</span>
              <span className="mobile-tier-label">{isMr ? 'महागोचर (४)' : 'Major (4)'}</span>
            </button>
            <button
              type="button"
              aria-pressed={tierFilter === 'FAST'}
              onClick={() => setTierFilter('FAST')}
              className={`segmented-btn ${tierFilter === 'FAST' ? 'active' : ''}`}
            >
              <Gauge size={12} strokeWidth={1.75} />
              <span className="desktop-tier-label">{isMr ? 'जलद गोचर (५)' : 'Fast Triggers (5)'}</span>
              <span className="mobile-tier-label">{isMr ? 'जलद (५)' : 'Fast (5)'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.73rem', color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--semantic-supportive-fg)' }} />
              {isMr ? 'शुभ' : 'Favorable'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--semantic-neutral-fg)' }} />
              {isMr ? 'मिश्र' : 'Mixed'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--semantic-challenging-fg)' }} />
              {isMr ? 'सावधगिरी' : 'Challenging'}
            </span>
          </div>
        </div>

        <div
          className={`planet-guide-strip planet-guide-strip--flush ${stripModifier}`}
          role="tablist"
          aria-label="Transit Planet Selector"
        >
          {displayedPlanets.map((p) => {
            const itemAnalysis = transitAnalyses[p];
            const isSelected = selectedPlanet === p;
            const pCol = PC[p];
            const dotCol = getDotColor(itemAnalysis.overallTransitVerdict);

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
                    title={getDotTitle(itemAnalysis.overallTransitVerdict)}
                    style={{ width: 6, height: 6, borderRadius: '50%', background: dotCol }}
                  />
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: isSelected ? 700 : 600, color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                  {formatPlanet(p)}
                </span>
                <span className="font-mono" style={{ fontSize: '0.63rem', color: 'var(--text-muted)' }}>
                  {isMr ? `चं:${itemAnalysis.houseFromMoon}` : `M${itemAnalysis.houseFromMoon}·L${itemAnalysis.houseFromLagna}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Active Transit Detail Card + Flush Metrics Strip ──────────────── */}
      {activeAnalysis && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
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
                      activeAnalysis.overallTransitVerdict === 'Favorable'
                        ? 'badge-supportive'
                        : activeAnalysis.overallTransitVerdict === 'Challenging'
                        ? 'badge-challenging'
                        : 'badge-neutral'
                    }`}
                  >
                    {activeAnalysis.overallTransitVerdictLabel}
                  </span>
                  <span className={`badge ${activeAnalysis.speedTier === 'Major Cycle' ? 'badge-gold' : 'badge-subtle'}`}>
                    {activeAnalysis.speedTierLabel}
                  </span>
                  {activeAnalysis.sadeSatiStatus?.isSadeSati && (
                    <span className="badge badge-crimson">
                      <AlertTriangle size={11} strokeWidth={1.75} /> {activeAnalysis.sadeSatiStatus.title}
                    </span>
                  )}
                  {activeAnalysis.dhaiyaStatus?.isDhaiya && (
                    <span className="badge badge-crimson">
                      <AlertTriangle size={11} strokeWidth={1.75} /> {activeAnalysis.dhaiyaStatus.title}
                    </span>
                  )}
                  {activeAnalysis.isRetrograde && (
                    <span className="badge badge-violet">
                      ℞ {isMr ? 'वक्री' : 'Retrograde'}
                    </span>
                  )}
                </div>

                <div className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                  {formatSign(activeAnalysis.transitSign)} · {activeAnalysis.transitDegreeStr} · {activeAnalysis.transitDignityDisplay}
                </div>
              </div>

              {/* Dual-Reference Compact Readout */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', minWidth: 210 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{isMr ? 'चंद्र लग्नापासून' : 'From Moon'}</span>
                  <span className="font-mono" style={{ fontWeight: 700, color: activeAnalysis.isBeneficFromMoon ? 'var(--semantic-supportive-fg)' : 'var(--semantic-challenging-fg)' }}>
                    {isMr ? `भाव ${activeAnalysis.houseFromMoon}` : `H${activeAnalysis.houseFromMoon}`} ({activeAnalysis.isBeneficFromMoon ? (isMr ? 'शुभ' : 'Benefic') : (isMr ? 'सावधगिरी' : 'Caution')})
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{isMr ? 'जन्म लग्नापासून' : 'From Lagna'}</span>
                  <span className="font-mono" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    {isMr ? `भाव ${activeAnalysis.houseFromLagna}` : `H${activeAnalysis.houseFromLagna}`}
                  </span>
                </div>
              </div>
            </div>

            <p style={{ margin: '12px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {activeAnalysis.summary}
            </p>
          </div>

          <div className="kpi-strip kpi-strip--flush">
            <div className="kpi-cell">
              <div className="kpi-label">{isMr ? 'सक्रिय जीवनक्षेत्र' : 'Activated Domain'}</div>
              <div className="kpi-value" style={{ fontSize: '0.88rem' }}>
                {activeAnalysis.houseFromLagnaTitle}
              </div>
            </div>

            <div className="kpi-cell">
              <div className="kpi-label">{isMr ? 'चंद्र गोचर' : 'Chandra Gochar'}</div>
              <div className="kpi-value" style={{ fontSize: '0.88rem', color: activeAnalysis.isBeneficFromMoon ? 'var(--semantic-supportive-fg)' : 'var(--semantic-neutral-fg)' }}>
                {activeAnalysis.isBeneficFromMoon
                  ? (isMr ? 'शास्त्रीय शुभ स्थान' : 'Favorable House')
                  : (isMr ? 'संयम व दक्षता' : 'Patience & Vigilance')}
              </div>
            </div>

            <div className="kpi-cell">
              <div className="kpi-label">{isMr ? 'गोचर अवस्था' : 'Transit Dignity'}</div>
              <div className="kpi-value" style={{ fontSize: '0.88rem' }}>
                {activeAnalysis.transitDignityDisplay}
              </div>
            </div>

            <div className="kpi-cell">
              <div className="kpi-label">{isMr ? 'जन्म ग्रह संबंध' : 'Natal Hits'}</div>
              <div className="kpi-value font-mono" style={{ fontSize: '0.88rem', color: activeAnalysis.natalHits.length > 0 ? 'var(--accent-fg)' : 'var(--text-muted)' }}>
                {activeAnalysis.natalHits.length > 0
                  ? `${activeAnalysis.natalHits.length} ${isMr ? 'थेट पैलू' : 'Active'}`
                  : (isMr ? 'कोणतेही नाही' : 'None')}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Mobile Segmented Toggle (< 768px) ───────────────────────────── */}
      {activeAnalysis && (
        <div className="mobile-segmented-toggle" role="tablist" aria-label="Benefic vs Malefic Transit Toggle">
          <button
            type="button"
            role="tab"
            aria-selected={mobileColumnTab === 'supports'}
            onClick={() => setMobileColumnTab('supports')}
            className={`segmented-toggle-btn ${mobileColumnTab === 'supports' ? 'active-supports' : ''}`}
          >
            <CheckCircle2 size={14} strokeWidth={1.75} color="var(--semantic-supportive-fg)" />
            <span>{isMr ? `अनुकूल (${activeAnalysis.supportiveEffects.length})` : `Supports (${activeAnalysis.supportiveEffects.length})`}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileColumnTab === 'caution'}
            onClick={() => setMobileColumnTab('caution')}
            className={`segmented-toggle-btn ${mobileColumnTab === 'caution' ? 'active-caution' : ''}`}
          >
            <AlertTriangle size={14} strokeWidth={1.75} color="var(--semantic-challenging-fg)" />
            <span>{isMr ? `सावधगिरी (${activeAnalysis.cautionaryEffects.length})` : `Caution (${activeAnalysis.cautionaryEffects.length})`}</span>
          </button>
        </div>
      )}

      {/* ─── Two-Column Supportive vs. Caution Hairline Lists ──────────────── */}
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
          <div className="card balance-column balance-column--supports">
            <div className="card-header" style={{ marginBottom: '4px' }}>
              <h4 className="card-title" style={{ margin: 0, color: 'var(--semantic-supportive-fg)' }}>
                <CheckCircle2 size={15} strokeWidth={1.75} />
                <span>
                  {isMr
                    ? `सध्या ${formatPlanet(selectedPlanet)} चे शुभ प्रभाव`
                    : `Where Current ${formatPlanet(selectedPlanet)} Supports You`}
                </span>
              </h4>
              <span className="font-mono text-xs text-muted">{activeAnalysis.supportiveEffects.length}</span>
            </div>

            <div className="obs-list">
              {activeAnalysis.supportiveEffects.map((item, idx) => (
                <div key={idx} className="obs-row">
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {item.area}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
                    {item.effect}
                  </p>
                  <div className="reason-tag">
                    <strong>{isMr ? 'गोचर कारण: ' : 'Gochar Reason: '}</strong>
                    {item.gocharReason}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card balance-column balance-column--caution">
            <div className="card-header" style={{ marginBottom: '4px' }}>
              <h4 className="card-title" style={{ margin: 0, color: 'var(--semantic-challenging-fg)' }}>
                <AlertTriangle size={15} strokeWidth={1.75} />
                <span>
                  {isMr
                    ? `सध्या ${formatPlanet(selectedPlanet)} चे सावधगिरीचे पैलू`
                    : `Where Current ${formatPlanet(selectedPlanet)} Tests You`}
                </span>
              </h4>
              <span className="font-mono text-xs text-muted">{activeAnalysis.cautionaryEffects.length}</span>
            </div>

            <div className="obs-list">
              {activeAnalysis.cautionaryEffects.map((item, idx) => (
                <div key={idx} className="obs-row">
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {item.area}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
                    {item.effect}
                  </p>
                  <div className="reason-tag">
                    <strong>{isMr ? 'गोचर कारण: ' : 'Gochar Reason: '}</strong>
                    {item.gocharReason}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── Live Transit-to-Natal Direct Hits ────────────────────────────── */}
      {activeAnalysis && (
        <div className="card">
          <div className="card-header" style={{ marginBottom: '4px' }}>
            <h4 className="card-title" style={{ margin: 0 }}>
              <Eye size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span>
                {isMr
                  ? `थेट गोचर व जन्मकुंडली संबंध (युती व दृष्टी)`
                  : `Live Transit-to-Natal Hits & Drishtis`}
              </span>
            </h4>
            <span className="font-mono text-xs text-muted">{activeAnalysis.natalHits.length}</span>
          </div>

          {activeAnalysis.natalHits.length === 0 ? (
            <p style={{ margin: '10px 0 0', color: 'var(--text-muted)', fontSize: '0.84rem', lineHeight: 1.58 }}>
              {isMr
                ? `कोणतीही थेट युती किंवा दृष्टी नाही — गोचर ${formatPlanet(selectedPlanet)} सध्या स्वतंत्रपणे कार्य करत आहे.`
                : `No direct cross-planetary aspects active right now — transiting ${formatPlanet(selectedPlanet)} operates independently.`}
            </p>
          ) : (
            <div className="obs-list">
              {activeAnalysis.natalHits.map((hit, idx) => (
                <div key={idx} className="obs-row">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      {hit.title}
                    </span>
                    <span className={`badge ${hit.isSupportive ? 'badge-supportive' : 'badge-challenging'}`}>
                      {hit.isSupportive ? (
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
                    {hit.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── Collapsible 9-Planet Gochar Table (Flush) ────────────────────── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <button
          type="button"
          className="accordion-trigger"
          aria-expanded={showFullTable}
          onClick={() => setShowFullTable(prev => !prev)}
          style={{ padding: '14px 20px' }}
        >
          <span className="card-title">
            <Table size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
            <span>{isMr ? 'सर्व ९ ग्रहांचे गोचर एकत्रित कोष्टक' : '9-Planet Gochar Reference Table'}</span>
          </span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            {showFullTable ? (
              <>
                <ChevronUp size={14} />
                <span>{isMr ? 'लपवा' : 'Collapse'}</span>
              </>
            ) : (
              <>
                <ChevronDown size={14} />
                <span>{isMr ? 'सर्व पाहा' : 'Expand'}</span>
              </>
            )}
          </span>
        </button>

        {showFullTable && (
          <div className="fade-in" style={{ borderTop: '1px solid var(--border-hairline)', overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th className="sticky-col-1">{isMr ? 'ग्रह' : 'Planet'}</th>
                  <th>{isMr ? 'गोचर रास' : 'Transit Sign'}</th>
                  <th>{isMr ? 'चंद्र भाव' : 'From Moon'}</th>
                  <th>{isMr ? 'लग्न भाव' : 'From Lagna'}</th>
                  <th>{isMr ? 'अवस्था' : 'Dignity'}</th>
                  <th>{isMr ? 'प्रकार' : 'Tier'}</th>
                  <th>{isMr ? 'फलादेश' : 'Verdict'}</th>
                </tr>
              </thead>
              <tbody>
                {ALL_NINE_PLANETS.map((p) => {
                  const item = transitAnalyses[p];
                  const pCol = PC[p];
                  return (
                    <tr
                      key={p}
                      onClick={() => setSelectedPlanet(p)}
                      style={{
                        cursor: 'pointer',
                        background: selectedPlanet === p ? 'var(--brand-glow)' : undefined,
                      }}
                    >
                      <td className="sticky-col-1" style={{ fontWeight: 700, color: pCol, whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <PlanetGlyph planet={p} size={14} color={pCol} />
                          <span>{formatPlanet(p)}</span>
                          {item.isRetrograde && <span style={{ color: 'var(--violet-300)', fontSize: '0.7rem' }}>℞</span>}
                        </div>
                      </td>
                      <td>{formatSign(item.transitSign)}</td>
                      <td>
                        <span className="font-mono" style={{ fontWeight: 600, color: item.isBeneficFromMoon ? 'var(--semantic-supportive-fg)' : 'var(--semantic-challenging-fg)' }}>
                          {isMr ? `भा${item.houseFromMoon}` : `H${item.houseFromMoon}`}
                        </span>
                      </td>
                      <td className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                        {isMr ? `भा${item.houseFromLagna}` : `H${item.houseFromLagna}`}
                      </td>
                      <td>{item.transitDignityDisplay}</td>
                      <td>
                        <span style={{ fontSize: '0.74rem', color: item.speedTier === 'Major Cycle' ? 'var(--accent-fg)' : 'var(--text-muted)', fontWeight: 600 }}>
                          {item.speedTier === 'Major Cycle' ? (isMr ? 'दीर्घकालीन' : 'Major') : (isMr ? 'अल्पकालीन' : 'Fast')}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            item.overallTransitVerdict === 'Favorable'
                              ? 'badge-supportive'
                              : item.overallTransitVerdict === 'Challenging'
                              ? 'badge-challenging'
                              : 'badge-neutral'
                          }`}
                        >
                          {item.overallTransitVerdict}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-muted" style={{ lineHeight: 1.6, textAlign: 'center', maxWidth: 760, margin: '0 auto' }}>
        {isMr
          ? 'गोचर फलादेश बृहत् पराशर होराशास्त्र (BPHS) व फलदीपिका नियमांवर आधारित आहेत.'
          : 'Gochar computed via Parashara & Phaladeepika principles — Chandra Lagna governs experience quality; Janma Lagna anchors the activated house.'}
      </p>
    </div>
  );
}
