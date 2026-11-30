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
  Zap,
  AlertTriangle,
  Sparkles,
  Eye,
  Check,
  Table,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

interface Props {
  chart: KundaliChart;
}

export default function CurrentSky({ chart }: Props) {
  const { language, t, formatPlanet, formatSign } = useLanguage();
  const PC = usePlanetColors();
  const isMr = language === 'mr';

  // Live Transit Chart state
  const [transitDate, setTransitDate] = useState<Date>(() => new Date());
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetName>('Saturn');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'MAJOR' | 'FAST'>('ALL');
  const [showFullTable, setShowFullTable] = useState(false);
  const [mobileColumnTab, setMobileColumnTab] = useState<'supports' | 'caution'>('supports');

  // Compute live transit chart
  const transitChart = useMemo(() => {
    return getLiveTransitChart(chart, transitDate);
  }, [chart, transitDate]);

  const refresh = useCallback(() => {
    setTransitDate(new Date());
  }, []);

  // Compute transit deep dive balance for all 9 planets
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

  // Helper for dot indicator color
  const getDotColor = (verdict: 'Favorable' | 'Mixed' | 'Challenging') => {
    if (verdict === 'Favorable') return '#10b981'; // Emerald
    if (verdict === 'Challenging') return '#ef4444'; // Crimson
    return '#f59e0b'; // Amber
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

  // Timestamp formatting
  const timeStr = transitDate.toLocaleTimeString(isMr ? 'mr-IN' : 'en-IN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const dateStr = transitDate.toLocaleDateString(isMr ? 'mr-IN' : 'en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  // Quick celestial stats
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

  // Filtered planet list for selector bar
  const displayedPlanets = useMemo(() => {
    if (tierFilter === 'MAJOR') return MAJOR_PLANETS;
    if (tierFilter === 'FAST') return FAST_PLANETS;
    return ALL_NINE_PLANETS;
  }, [tierFilter]);

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* ─── Hero Celestial Header ────────────────────────────────────────── */}
      <div className="card card-hero" style={{ padding: '1.4rem 1.6rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Globe size={22} color="var(--brand-400)" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {isMr ? 'थेट गोचर (वर्तमान आकाश): शुभ विरुद्ध अशुभ सूक्ष्म परीक्षण' : 'Live Transit (Current Sky): Benefic vs. Malefic Deep Dive'}
              </h2>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0.3rem 0 0', lineHeight: 1.5 }}>
              {isMr
                ? 'जन्म चंद्र (चंद्र लग्न — बृहत् पराशर नियमावली) आणि जन्म लग्न यांच्या संदर्भातील थेट ग्रहांचे गोचर व परस्पर दृष्टी.'
                : 'Classical Gochar analysis measured strictly from Natal Moon (Chandra Lagna) and Natal Lagna with live planetary Parashari Drishtis.'}
            </p>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
              {isMr ? 'थेट स्थिती:' : 'Live Sky as of'} <b>{dateStr}</b> {isMr ? 'वेळ' : 'at'} <b>{timeStr}</b> · Lahiri Ayanamsha <b>{transitChart.ayanamsha.toFixed(3)}°</b>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
              <span className="badge badge-teal" style={{ fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Moon size={11} /> {isMr ? 'जन्म चंद्र रास: ' : 'Natal Moon: '}
                <b>{formatSign(chart.planets.Moon.sign)}</b>
              </span>
              <span className="badge badge-neutral" style={{ fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Compass size={11} /> {isMr ? 'जन्म लग्न रास: ' : 'Natal Lagna: '}
                <b>{formatSign(chart.lagnaSign)}</b>
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              className="btn btn-primary"
              onClick={refresh}
              style={{ fontSize: '0.84rem', padding: '0.5rem 1.1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <RefreshCw size={13} />
              <span>{isMr ? 'आकाश ताजे करा' : 'Refresh Sky'}</span>
            </button>
          </div>
        </div>

        {/* Quick Celestial Stats Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '0.75rem',
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          {/* Shani Cycle Status */}
          <div style={{ background: 'var(--surface-overlay)', padding: '0.65rem 0.9rem', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isMr ? 'शनी गोचर प्रभाव' : 'Saturn Karmic Cycle'}
            </div>
            <div
              style={{
                fontSize: '0.98rem',
                fontWeight: 800,
                color: saturnAnalysis?.sadeSatiStatus?.isSadeSati || saturnAnalysis?.dhaiyaStatus?.isDhaiya ? '#ef4444' : '#10b981',
                marginTop: '0.15rem',
              }}
            >
              {sadeSatiLabel}
            </div>
          </div>

          {/* Retrograde Count */}
          <div style={{ background: 'var(--surface-overlay)', padding: '0.65rem 0.9rem', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isMr ? 'वक्री ग्रह (थेट आकाश)' : 'Retrograde Planets'}
            </div>
            <div
              style={{
                fontSize: '0.98rem',
                fontWeight: 800,
                color: retroPlanets.length > 0 ? '#b580ff' : 'var(--text-primary)',
                marginTop: '0.15rem',
              }}
            >
              {retroPlanets.length > 0
                ? `${retroPlanets.length} (${retroPlanets.map(p => formatPlanet(p)).join(', ')})`
                : (isMr ? 'कोणताही नाही (मार्गी)' : 'None (All Direct)')}
            </div>
          </div>

          {/* Major Karmic Cycles Count */}
          <div style={{ background: 'var(--surface-overlay)', padding: '0.65rem 0.9rem', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isMr ? 'दीर्घकालीन महागोचर' : 'Major Karmic Cycles'}
            </div>
            <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--brand-400)', marginTop: '0.15rem' }}>
              4 {isMr ? 'ग्रह (शनी, गुरू, राहू, केतू)' : 'Grahas (Sa, Ju, Ra, Ke)'}
            </div>
          </div>

          {/* Total Tracked */}
          <div style={{ background: 'var(--surface-overlay)', padding: '0.65rem 0.9rem', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isMr ? 'एकूण गोचर ग्रह' : 'Total Tracked'}
            </div>
            <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
              9 {isMr ? 'नवग्रह' : 'Navagrahas'}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Speed Tier Switcher & Legend ─────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.4rem', background: 'var(--surface-overlay)', padding: '0.25rem', borderRadius: 'var(--radius-sm)' }}>
          <button
            onClick={() => setTierFilter('ALL')}
            style={{
              padding: '0.35rem 0.8rem',
              borderRadius: 'var(--radius-xs)',
              fontSize: '0.78rem',
              fontWeight: tierFilter === 'ALL' ? 700 : 500,
              background: tierFilter === 'ALL' ? 'var(--surface-raised)' : 'transparent',
              color: tierFilter === 'ALL' ? 'var(--text-primary)' : 'var(--text-muted)',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <span className="desktop-tier-label">{isMr ? 'सर्व ९ ग्रह' : 'All 9 Grahas'}</span>
            <span className="mobile-tier-label">{isMr ? 'सर्व (९)' : 'All (9)'}</span>
          </button>
          <button
            onClick={() => setTierFilter('MAJOR')}
            style={{
              padding: '0.35rem 0.8rem',
              borderRadius: 'var(--radius-xs)',
              fontSize: '0.78rem',
              fontWeight: tierFilter === 'MAJOR' ? 700 : 500,
              background: tierFilter === 'MAJOR' ? 'var(--surface-raised)' : 'transparent',
              color: tierFilter === 'MAJOR' ? 'var(--brand-400)' : 'var(--text-muted)',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <span className="desktop-tier-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Hourglass size={12} />
              {isMr ? 'दीर्घकालीन महागोचर (शनी, गुरू, राहू, केतू)' : 'Major Cycles (Sa, Ju, Ra, Ke)'}
            </span>
            <span className="mobile-tier-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <Hourglass size={11} />
              {isMr ? 'महागोचर (४)' : 'Major (4)'}
            </span>
          </button>
          <button
            onClick={() => setTierFilter('FAST')}
            style={{
              padding: '0.35rem 0.8rem',
              borderRadius: 'var(--radius-xs)',
              fontSize: '0.78rem',
              fontWeight: tierFilter === 'FAST' ? 700 : 500,
              background: tierFilter === 'FAST' ? 'var(--surface-raised)' : 'transparent',
              color: tierFilter === 'FAST' ? '#10b981' : 'var(--text-muted)',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <span className="desktop-tier-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Zap size={12} />
              {isMr ? 'अल्पकालीन गोचर (सूर्य, चंद्र, मंगळ, बुध, शुक्र)' : 'Fast Triggers (Su, Mo, Ma, Me, Ve)'}
            </span>
            <span className="mobile-tier-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <Zap size={11} />
              {isMr ? 'जलद (५)' : 'Fast (5)'}
            </span>
          </button>
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
            {isMr ? 'शुभ गोचर' : 'Favorable'}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
            {isMr ? 'मिश्र' : 'Mixed'}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
            {isMr ? 'सावधगिरी' : 'Challenging'}
          </span>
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
        aria-label="Transit Planet Selector"
      >
        {displayedPlanets.map((p) => {
          const itemAnalysis = transitAnalyses[p];
          const isSelected = selectedPlanet === p;
          const pCol = PC[p];
          const dotCol = getDotColor(itemAnalysis.overallTransitVerdict);
          const isMajor = MAJOR_PLANETS.includes(p);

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

              {/* Speed Tier Pill Tag */}
              <span
                style={{
                  fontSize: '0.65rem',
                  padding: '0.1rem 0.35rem',
                  borderRadius: 'var(--radius-xs)',
                  background: isMajor ? 'rgba(184, 155, 114, 0.2)' : 'rgba(100, 116, 139, 0.15)',
                  color: isMajor ? '#C2410C' : 'var(--text-muted)',
                  fontWeight: 600,
                }}
              >
                {isMajor ? (isMr ? 'महागोचर' : 'Major') : (isMr ? 'अल्प' : 'Fast')}
              </span>

              {/* Verdict Dot */}
              <span
                title={getDotTitle(itemAnalysis.overallTransitVerdict)}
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

      {/* ─── Active Transit Header Card ───────────────────────────────────── */}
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

                  {/* Verdict Badge */}
                  <span
                    style={{
                      background: activeAnalysis.overallTransitVerdict === 'Favorable' ? '#10b98122' : activeAnalysis.overallTransitVerdict === 'Challenging' ? '#ef444422' : '#f59e0b22',
                      color: activeAnalysis.overallTransitVerdict === 'Favorable' ? '#10b981' : activeAnalysis.overallTransitVerdict === 'Challenging' ? '#ef4444' : '#f59e0b',
                      border: `1px solid ${getDotColor(activeAnalysis.overallTransitVerdict)}55`,
                      borderRadius: 'var(--radius-xs)',
                      padding: '0.2rem 0.6rem',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                    }}
                  >
                    {activeAnalysis.overallTransitVerdictLabel}
                  </span>

                  {/* Speed Tier Badge */}
                  <span
                    className={`badge ${activeAnalysis.speedTier === 'Major Cycle' ? 'badge-gold' : 'badge-neutral'}`}
                    style={{ fontSize: '0.74rem' }}
                  >
                    {activeAnalysis.speedTierLabel}
                  </span>

                  {/* Special Saturn Badges */}
                  {activeAnalysis.sadeSatiStatus?.isSadeSati && (
                    <span className="badge badge-crimson" style={{ fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <AlertTriangle size={12} /> {activeAnalysis.sadeSatiStatus.title}
                    </span>
                  )}
                  {activeAnalysis.dhaiyaStatus?.isDhaiya && (
                    <span className="badge badge-crimson" style={{ fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <AlertTriangle size={12} /> {activeAnalysis.dhaiyaStatus.title}
                    </span>
                  )}

                  {/* Motion Badges */}
                  {activeAnalysis.isRetrograde && (
                    <span className="badge badge-violet" style={{ fontSize: '0.74rem' }}>
                      ℞ {isMr ? 'वक्री' : 'Retrograde'}
                    </span>
                  )}
                </div>

                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
                  <b>{formatSign(activeAnalysis.transitSign)}</b> · {activeAnalysis.transitDegreeStr} · {activeAnalysis.transitDignityDisplay}
                </div>
              </div>
            </div>

            {/* Right: Dual-Reference Quick Badges */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 220 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface-overlay)', padding: '0.4rem 0.75rem', borderRadius: 'var(--radius-xs)', fontSize: '0.78rem' }}>
                <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Moon size={11} /> {isMr ? 'चंद्र लग्नापासून' : 'From Natal Moon'}:
                </span>
                <span style={{ fontWeight: 700, color: activeAnalysis.isBeneficFromMoon ? '#10b981' : '#ef4444' }}>
                  {isMr ? `${activeAnalysis.houseFromMoon} वा भाव` : `House ${activeAnalysis.houseFromMoon}`}
                  {' '}({activeAnalysis.isBeneficFromMoon ? (isMr ? 'शुभ' : 'Benefic') : (isMr ? 'सावधगिरी' : 'Caution')})
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface-overlay)', padding: '0.4rem 0.75rem', borderRadius: 'var(--radius-xs)', fontSize: '0.78rem' }}>
                <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Compass size={11} /> {isMr ? 'जन्म लग्नापासून' : 'From Natal Lagna'}:
                </span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {isMr ? `${activeAnalysis.houseFromLagna} वा भाव` : `House ${activeAnalysis.houseFromLagna}`}
                </span>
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
                {isMr ? 'सक्रिय जीवनक्षेत्र (लग्न)' : 'Activated Domain (Lagna)'}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
                {activeAnalysis.houseFromLagnaTitle}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {isMr ? 'शास्त्रीय गोचर (चंद्र)' : 'Classical Chandra Gochar'}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: activeAnalysis.isBeneficFromMoon ? '#10b981' : '#f59e0b', marginTop: '0.15rem' }}>
                {activeAnalysis.isBeneficFromMoon
                  ? (isMr ? 'शास्त्रीय शुभ स्थान' : 'Classically Favorable House')
                  : (isMr ? 'संयम व दक्षतेचे स्थान' : 'Requires Patience & Vigilance')}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {isMr ? 'गोचर अवस्था' : 'Transit Dignity'}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
                {activeAnalysis.transitDignityDisplay}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {isMr ? 'थेट जन्म ग्रह संबंध' : 'Active Natal Hits'}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: activeAnalysis.natalHits.length > 0 ? 'var(--brand-400)' : 'var(--text-muted)', marginTop: '0.15rem' }}>
                {activeAnalysis.natalHits.length > 0
                  ? `${activeAnalysis.natalHits.length} ${isMr ? 'थेट पैलू (युती/दृष्टी)' : 'Hits (Conjunction/Drishti)'}`
                  : (isMr ? 'कोणतीही थेट दृष्टी नाही' : 'Independent (No Direct Hits)')}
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
        <div className="mobile-segmented-toggle" role="tablist" aria-label="Benefic vs Malefic Transit Toggle">
          <button
            type="button"
            role="tab"
            aria-selected={mobileColumnTab === 'supports'}
            onClick={() => setMobileColumnTab('supports')}
            className={`segmented-toggle-btn ${mobileColumnTab === 'supports' ? 'active-supports' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
          >
            <Sparkles size={14} color="#10b981" />
            <span>{isMr ? `अनुकूल प्रभाव (${activeAnalysis.supportiveEffects.length})` : `Where It Supports (${activeAnalysis.supportiveEffects.length})`}</span>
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
            <span>{isMr ? `सावधगिरी क्षेत्रे (${activeAnalysis.cautionaryEffects.length})` : `Caution Areas (${activeAnalysis.cautionaryEffects.length})`}</span>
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
          {/* ─── LEFT COLUMN: Where Planet Supports You Right Now ─────────── */}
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
                  {isMr
                    ? `सध्या ${formatPlanet(selectedPlanet)} चे शुभ व अनुकूल प्रभाव`
                    : `Where Current ${formatPlanet(selectedPlanet)} Supports You (Benefic Effects)`}
                </h4>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
                {isMr
                  ? 'सध्याच्या गोचर स्थितीमुळे तुमच्या जीवनात वाढ, गती व संरक्षण मिळणारी क्षेत्रे'
                  : 'Specific life sectors where this transiting Graha brings growth, momentum, and favorable openings'}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {activeAnalysis.supportiveEffects.map((item, idx) => (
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
                    {isMr ? 'गोचर कारण: ' : 'Gochar Reason: '}
                    {item.gocharReason}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ─── RIGHT COLUMN: Where Planet Tests You Right Now ───────────── */}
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
                  {isMr
                    ? `सध्या ${formatPlanet(selectedPlanet)} चे सावधगिरीचे पैलू`
                    : `Where Current ${formatPlanet(selectedPlanet)} Tests You (Caution Areas)`}
                </h4>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
                {isMr
                  ? 'सध्याच्या गोचरामुळे संयम, शिस्त व सावधगिरी बाळगण्याची क्षेत्रे'
                  : 'Friction points and life spheres demanding conscious patience, discipline, and tactical care'}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {activeAnalysis.cautionaryEffects.map((item, idx) => (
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
                    {isMr ? 'गोचर कारण: ' : 'Gochar Reason: '}
                    {item.gocharReason}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── Live Transit-to-Natal Direct Hits & Drishtis Panel ──────────── */}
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
                {isMr
                  ? `थेट गोचर व जन्मकुंडली संबंध (युती व पराशरी दृष्टी)`
                  : `Live Transit-to-Natal Direct Hits & Parashari Drishtis`}
              </span>
            </h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
              {isMr
                ? `गोचर ${formatPlanet(selectedPlanet)} थेट जन्मकालीन ग्रहांवरून जात आहे का किंवा त्यांच्यावर दृष्टी टाकत आहे का याचे अचूक विश्लेषण.`
                : `Active conjunctions and classical Parashari aspects between currently transiting ${formatPlanet(selectedPlanet)} and your birth chart planets.`}
            </p>
          </div>

          {activeAnalysis.natalHits.length === 0 ? (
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
              {isMr
                ? `कोणतीही थेट युती किंवा पराशरी दृष्टी नाही — गोचर ${formatPlanet(selectedPlanet)} सध्या तुमच्या जन्मकालीन ग्रहांना थेट स्पर्श न करता स्वतंत्रपणे कार्य करत आहे.`
                : `No direct cross-planetary aspects or conjunctions active right now — transiting ${formatPlanet(selectedPlanet)} is operating autonomously without direct aspectual pressure on your birth planets.`}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '0.85rem',
              }}
            >
              {activeAnalysis.natalHits.map((hit, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--surface-overlay)',
                    border: `1px solid ${hit.isSupportive ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.4rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                      {hit.title}
                    </span>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '0.15rem 0.5rem',
                        borderRadius: 'var(--radius-xs)',
                        background: hit.isSupportive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        color: hit.isSupportive ? '#10b981' : '#ef4444',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}
                    >
                      {hit.isSupportive ? (
                        <>
                          <Check size={11} />
                          <span>{isMr ? 'शुभ प्रभाव' : 'Supportive Hit'}</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle size={11} />
                          <span>{isMr ? 'दबाव / आव्हान' : 'Pressure / Challenge'}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.81rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {hit.description}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── Collapsible 9-Planet Full Sky Overview Table ─────────────────── */}
      <div
        className="card"
        style={{
          padding: '1.1rem 1.4rem',
          borderRadius: 'var(--radius-md)',
          background: 'var(--surface-raised)',
        }}
      >
        <div
          onClick={() => setShowFullTable(prev => !prev)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Table size={16} color="var(--brand-400)" />
            <span style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
              {isMr ? 'सर्व ९ ग्रहांचे गोचर एकत्रित कोष्टक' : 'Complete 9-Planet Gochar Reference Table'}
            </span>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--brand-400)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
            {showFullTable ? (
              <>
                <ChevronUp size={14} />
                <span>{isMr ? 'लपवा' : 'Collapse'}</span>
              </>
            ) : (
              <>
                <ChevronDown size={14} />
                <span>{isMr ? 'सर्व पाहा' : 'View All'}</span>
              </>
            )}
          </span>
        </div>

        {showFullTable && (
          <div style={{ marginTop: '1rem', overflowX: 'auto' }} className="fade-in">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ borderBottom: '1.5px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th className="sticky-col-1" style={{ padding: '0.6rem 0.5rem' }}>{isMr ? 'ग्रह' : 'Planet'}</th>
                  <th style={{ padding: '0.6rem 0.5rem' }}>{isMr ? 'गोचर रास' : 'Transit Sign'}</th>
                  <th style={{ padding: '0.6rem 0.5rem' }}>{isMr ? 'चंद्र लग्न भाव' : 'From Moon'}</th>
                  <th style={{ padding: '0.6rem 0.5rem' }}>{isMr ? 'जन्म लग्न भाव' : 'From Lagna'}</th>
                  <th style={{ padding: '0.6rem 0.5rem' }}>{isMr ? 'गोचर प्रतिष्ठा' : 'Dignity'}</th>
                  <th style={{ padding: '0.6rem 0.5rem' }}>{isMr ? 'गोचर प्रकार' : 'Speed Tier'}</th>
                  <th style={{ padding: '0.6rem 0.5rem' }}>{isMr ? 'एकूण फलादेश' : 'Verdict'}</th>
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
                        borderBottom: '1px solid var(--border-subtle)',
                        cursor: 'pointer',
                        background: selectedPlanet === p ? `${pCol}12` : 'transparent',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      <td className="sticky-col-1" style={{ padding: '0.65rem 0.5rem', fontWeight: 700, color: pCol, whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <PlanetGlyph planet={p} size={14} color={pCol} />
                          <span>{formatPlanet(p)}</span>
                          {item.isRetrograde && <span style={{ color: '#b580ff', fontSize: '0.7rem' }}>℞</span>}
                        </div>
                      </td>
                      <td style={{ padding: '0.65rem 0.5rem' }}>
                        {formatSign(item.transitSign)}
                      </td>
                      <td style={{ padding: '0.65rem 0.5rem' }}>
                        <span style={{ fontWeight: 700, color: item.isBeneficFromMoon ? '#10b981' : '#ef4444' }}>
                          {isMr ? `${item.houseFromMoon} वा भाव` : `House ${item.houseFromMoon}`}
                        </span>
                      </td>
                      <td style={{ padding: '0.65rem 0.5rem' }}>
                        {isMr ? `${item.houseFromLagna} वा भाव` : `House ${item.houseFromLagna}`}
                      </td>
                      <td style={{ padding: '0.65rem 0.5rem' }}>
                        {item.transitDignityDisplay}
                      </td>
                      <td style={{ padding: '0.65rem 0.5rem' }}>
                        <span style={{ fontSize: '0.72rem', color: item.speedTier === 'Major Cycle' ? '#C2410C' : 'var(--text-muted)' }}>
                          {item.speedTier === 'Major Cycle' ? (isMr ? 'दीर्घकालीन' : 'Major') : (isMr ? 'अल्पकालीन' : 'Trigger')}
                        </span>
                      </td>
                      <td style={{ padding: '0.65rem 0.5rem' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '0.15rem 0.45rem',
                            borderRadius: 'var(--radius-xs)',
                            background: `${getDotColor(item.overallTransitVerdict)}22`,
                            color: getDotColor(item.overallTransitVerdict),
                          }}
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

      <p className="text-xs text-muted mt-2" style={{ lineHeight: 1.6, textAlign: 'center', maxWidth: 800, marginInline: 'auto' }}>
        {isMr
          ? 'गोचर फलादेश शास्त्रीय बृहत् पराशर होराशास्त्र (BPHS) आणि फलदीपिका नियमांवर आधारित आहेत. चंद्र लग्न हे गोचर फळांसाठी मुख्य मानले जाते, तर जन्म लग्न हे घटना प्रत्यक्ष कुठे घडतील हे निश्चित करते.'
          : 'Transit (Gochar) effects are computed in strict accordance with Maharishi Parashara and Phaladeepika principles. Chandra Lagna (Natal Moon) determines the quality of psychological and material experience, while Janma Lagna anchors the physical house activated.'}
      </p>
    </div>
  );
}
