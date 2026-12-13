import React, { useState, useMemo } from 'react';
import type { KundaliChart, Planet } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import {
  VARGA_ORDER,
  VARGA_INFO,
  buildDivisionalChart,
  type VargaDivision,
} from '../../core/varga';
import {
  generateVargaInterpretation,
  type VargaObservation,
} from '../../core/vargaInterpretations';
import { NorthIndianChart } from './KundaliCharts';
import { useLanguage } from '../../context/LanguageContext';
import { usePlanetColors } from '../../utils/planetColors';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';
import {
  Settings,
  ChevronUp,
  ChevronDown,
  Scale,
  BookOpen,
  AlertTriangle,
  Compass,
  Orbit,
  CheckCircle2,
  Flame,
} from 'lucide-react';

interface Props {
  chart: KundaliChart;
}

const PLANET_ORDER: Planet[] = [
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
];

export default function DivisionalCharts({ chart }: Props) {
  const { language, t, formatPlanet, formatSign, formatDignity } = useLanguage();
  const PC = usePlanetColors();
  const [selectedDivision, setSelectedDivision] = useState<VargaDivision>(1);
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(null);
  const [showTechnical, setShowTechnical] = useState(false);
  const [showPlanetInsights, setShowPlanetInsights] = useState(false);

  const divChart = useMemo(() => {
    return buildDivisionalChart(chart, selectedDivision);
  }, [chart, selectedDivision]);

  const interpretation = useMemo(() => {
    return generateVargaInterpretation(divChart, language);
  }, [divChart, language]);

  const currentInfo = VARGA_INFO[selectedDivision];

  function handleSelectPlanet(p: string) {
    setSelectedPlanet(p === selectedPlanet ? null : p || null);
  }

  return (
    <div className="fade-in" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '24px' }}>
      {/* ─── Consolidated Header + Flush D1–D12 Matrix ──────────────────── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-hairline)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.12rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                {currentInfo.code} — {currentInfo.name}
              </h2>
              {currentInfo.sanskritName.toLowerCase() !== currentInfo.name.toLowerCase() && (
                <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                  ({currentInfo.sanskritName})
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
              {currentInfo.area}
            </div>
          </div>

          <div style={{ flexShrink: 0 }}>
            <div style={{ fontSize: '0.69rem', fontWeight: 500, color: 'var(--text-muted)' }}>{t('varga.vargaLagna')}</div>
            <div className="font-mono" style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent-fg)', marginTop: '2px', whiteSpace: 'nowrap' }}>
              {formatSign(divChart.lagnaSign)} · {divChart.lagnaDegreeFormatted}
            </div>
          </div>
        </div>

        {/* Flush D1–D12 Matrix */}
        <div className="varga-selector-grid" style={{ border: 'none', borderRadius: 0 }}>
          {VARGA_ORDER.map(d => {
            const info = VARGA_INFO[d];
            const isSel = selectedDivision === d;
            return (
              <button
                type="button"
                key={d}
                aria-pressed={isSel}
                onClick={() => {
                  setSelectedDivision(d);
                  setSelectedPlanet(null);
                }}
                className={`varga-chip ${isSel ? 'active' : ''}`}
                title={`${info.code} — ${info.name}: ${info.area}`}
              >
                <span
                  className="font-mono"
                  style={{
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    lineHeight: 1.15,
                    color: isSel ? 'var(--accent-fg)' : 'var(--text-primary)',
                  }}
                >
                  {info.code}
                </span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    lineHeight: 1.2,
                    color: isSel ? 'var(--text-primary)' : 'var(--text-muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%',
                    marginTop: '2px',
                  }}
                >
                  {info.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Main Split Workspace ────────────────────────────────────────── */}
      <div className="grid-chart-workspace">
        {/* Left Column: Divisional Chart & Planet Guide */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, textAlign: 'center' }}>
              {currentInfo.description}
            </p>
            <div className="chart-wrapper" style={{ width: '100%', maxWidth: 536 }}>
              <NorthIndianChart
                chart={divChart.syntheticChart}
                selectedPlanet={selectedPlanet}
                onSelectPlanet={handleSelectPlanet}
              />
            </div>
          </div>

          {/* Planet Guide & Technical Rule Disclosure */}
          <div className="card">
            <div className="card-header" style={{ marginBottom: '12px' }}>
              <span className="card-title">
                {t('varga.planetsIn')} {currentInfo.code} ({currentInfo.name})
              </span>
              <span className="text-xs text-muted">{t('varga.clickToInspect')}</span>
            </div>

            <div className="planet-guide-strip">
              {PLANET_ORDER.map(p => {
                const meta = PLANET_LABELS[p];
                const divP = divChart.planets[p];
                if (!meta || !divP) return null;
                const isSelected = selectedPlanet === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleSelectPlanet(isSelected ? '' : p)}
                    className={`planet-guide-cell ${isSelected ? 'is-selected' : ''}`}
                  >
                    <PlanetGlyph planet={p as any} size={14} color={PC[p]} />
                    <span style={{ fontSize: '0.7rem', fontWeight: isSelected ? 700 : 600, color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                      {formatPlanet(p)}
                    </span>
                    <span className="font-mono" style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>
                      {language === 'mr' ? `भा${divP.vargaHouse}` : `H${divP.vargaHouse}·${divP.vargaSign.substring(0, 3)}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Planet Detail (Flat Hairline Layout) */}
            {selectedPlanet && (() => {
              const p = selectedPlanet;
              const meta = PLANET_LABELS[p as keyof typeof PLANET_LABELS];
              const divP = divChart.planets[p];
              if (!meta || !divP) return null;

              return (
                <div className="fade-in" style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-hairline)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <PlanetGlyph planet={p as any} size={18} color={PC[p]} />
                      <span style={{ fontWeight: 700, fontSize: '0.96rem', color: PC[p] }}>
                        {formatPlanet(p)}
                      </span>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        ({meta.english} / {meta.sanskrit})
                      </span>
                      {divP.isRetrograde && <span className="badge badge-violet" style={{ fontSize: '0.67rem' }}>℞ {t('common.retrograde')}</span>}
                      {divP.isCombust && <span className="badge badge-crimson inline-flex items-center gap-1" style={{ fontSize: '0.67rem' }}><Flame size={10} /> {t('common.combust')}</span>}
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                      {currentInfo.code}: {formatSign(divP.vargaSign)} · H{divP.vargaHouse} · {divP.vargaDegreeFormatted}
                    </div>
                  </div>

                  <div className="font-mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginBottom: '10px' }}>
                    {t('varga.natalSign')}: {formatSign(divP.natalSign)} · H{divP.natalHouse} · {formatDegree(divP.natalDegreeInSign)}
                  </div>

                  <div className="kpi-strip kpi-strip--3">
                    {[
                      { label: t('varga.vargaDignity'), value: formatDignity(divP.dignity) },
                      { label: t('common.nakshatra'), value: divP.nakshatraName ? `${divP.nakshatraName} (P${divP.nakshatraPada ?? '—'})` : '—' },
                      { label: t('varga.natalStrength'), value: divP.strengthLevel ?? '—' },
                    ].map(({ label, value }) => (
                      <div key={label} className="kpi-cell" style={{ padding: '10px 12px' }}>
                        <div className="kpi-label">{label}</div>
                        <div className="kpi-value" style={{ fontSize: '0.84rem' }}>{value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Collapsible Technical Calculation Rules */}
            <div style={{ marginTop: '14px', borderTop: '1px solid var(--border-hairline)', paddingTop: '10px' }}>
              <button
                type="button"
                aria-expanded={showTechnical}
                className="quiet-link-btn"
                onClick={() => setShowTechnical(v => !v)}
                style={{ width: '100%', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.78rem' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Settings size={13} strokeWidth={1.75} />
                  <span>{t('varga.techCalcRules')} ({currentInfo.code} — {currentInfo.name})</span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  {showTechnical ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  <span>{showTechnical ? t('varga.hideRule') : t('varga.viewRule')}</span>
                </span>
              </button>

              {showTechnical && (
                <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-hairline)', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  <div className="grid-3" style={{ gap: '10px', marginBottom: '10px' }}>
                    <div>
                      <span className="text-muted" style={{ fontSize: '0.7rem', display: 'block' }}>Varga Name</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{currentInfo.name} ({currentInfo.sanskritName})</strong>
                    </div>
                    <div>
                      <span className="text-muted" style={{ fontSize: '0.7rem', display: 'block' }}>{t('varga.convention')}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{t('varga.parashariConvention')}</strong>
                    </div>
                    <div>
                      <span className="text-muted" style={{ fontSize: '0.7rem', display: 'block' }}>{t('varga.divisionFactor')}</span>
                      <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>{currentInfo.division} ({formatPartSize(30 / currentInfo.division)})</strong>
                    </div>
                  </div>
                  <p style={{ margin: 0, color: 'var(--text-primary)' }}>{currentInfo.rule}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Editorial Interpretation */}
        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                {interpretation.code} ({interpretation.name})
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '2px 0 0', color: 'var(--text-primary)' }}>
                {t('varga.interpretationHeading')}
              </h3>
            </div>

            <span
              className={`badge ${
                interpretation.overallTone === 'Supportive'
                  ? 'badge-supportive'
                  : interpretation.overallTone === 'Challenging'
                  ? 'badge-challenging'
                  : 'badge-neutral'
              }`}
            >
              {interpretation.overallTone === 'Supportive' ? (
                <>
                  <CheckCircle2 size={11} />
                  <span>{t('common.supportive')}</span>
                </>
              ) : interpretation.overallTone === 'Challenging' ? (
                <>
                  <AlertTriangle size={11} />
                  <span>{t('common.challenging')}</span>
                </>
              ) : (
                <>
                  <Scale size={11} />
                  <span>{t('common.mixed')}</span>
                </>
              )}
            </span>
          </div>

          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.6 }}>
            <strong style={{ color: 'var(--text-primary)' }}>{t('varga.toneSummary')}</strong> {interpretation.toneExplanation}
          </p>

          {/* 1. About */}
          <div style={{ marginBottom: '16px', paddingTop: '14px', borderTop: '1px solid var(--border-hairline)' }}>
            <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <BookOpen size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span>{t('varga.whatThisChartIsAbout')}</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {interpretation.about}
            </p>
          </div>

          {/* 2. Standout */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Compass size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span>{t('varga.whatStandsOut')}</span>
            </div>
            <div className="obs-list">
              {interpretation.standout.map((item, idx) => (
                <ObservationRow key={idx} item={item} />
              ))}
            </div>
          </div>

          {/* 3. Positives & 4. Watch-outs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '16px' }}>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--semantic-supportive-fg)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <CheckCircle2 size={12} />
                <span>{t('varga.positiveInfluences')}</span>
              </div>
              <div className="obs-list">
                {interpretation.positives.map((item, idx) => (
                  <ObservationRow key={idx} item={item} />
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--semantic-challenging-fg)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <AlertTriangle size={12} />
                <span>{t('varga.thingsToWatch')}</span>
              </div>
              <div className="obs-list">
                {interpretation.watchOuts.map((item, idx) => (
                  <ObservationRow key={idx} item={item} />
                ))}
              </div>
            </div>
          </div>

          {/* 5. Takeaway */}
          <div style={{ padding: '12px 0', borderTop: '1px solid var(--border-hairline)', marginBottom: '8px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '4px' }}>
              {t('varga.overallTakeaway')}
            </div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
              {interpretation.takeaway}
            </p>
          </div>

          {/* 6. Collapsible Planet Insights */}
          <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '10px' }}>
            <button
              type="button"
              aria-expanded={showPlanetInsights}
              className="quiet-link-btn"
              onClick={() => setShowPlanetInsights(v => !v)}
              style={{ width: '100%', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.8rem', color: 'var(--text-primary)' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Orbit size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                <span>{t('varga.planetInsights')} ({interpretation.planetInsights.length})</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)' }}>
                {showPlanetInsights ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                <span>{showPlanetInsights ? t('varga.hideInsights') : t('varga.viewInsights')}</span>
              </span>
            </button>

            {showPlanetInsights && (
              <div className="obs-list" style={{ marginTop: '8px' }}>
                {interpretation.planetInsights.map(pi => (
                  <div key={pi.planet} className="obs-row">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <PlanetGlyph planet={pi.planet as any} size={14} color={PC[pi.planet] || 'var(--text-primary)'} />
                        <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                          {formatPlanet(pi.planet)}
                        </span>
                        <span className="font-mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                          ({pi.placement})
                        </span>
                      </div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{pi.role}</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', lineHeight: 1.55 }}>
                      <div>
                        <span style={{ color: 'var(--semantic-supportive-fg)', fontWeight: 600 }}>{t('varga.positiveSide')} </span>
                        <span style={{ color: 'var(--text-secondary)' }}>{pi.positive}</span>
                      </div>
                      <div>
                        <span style={{ color: 'var(--semantic-challenging-fg)', fontWeight: 600 }}>{t('varga.challengeToNavigate')} </span>
                        <span style={{ color: 'var(--text-secondary)' }}>{pi.challenge}</span>
                      </div>
                    </div>

                    <div style={{ marginTop: '6px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      <strong>{t('varga.astrologicalRule')}</strong> {pi.technical}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="text-xs text-muted mt-3" style={{ fontSize: '0.7rem', lineHeight: 1.45 }}>
            {t('varga.disclaimer')}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── Sub-Component: Flat Hairline Observation Row ────────────────────────── */
function ObservationRow({ item }: { item: VargaObservation }) {
  const { language, t } = useLanguage();
  const [showTech, setShowTech] = useState(false);

  return (
    <div className="obs-row">
      <div style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
        {item.title}
      </div>

      <p style={{ margin: '4px 0 6px', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
        {item.explanation}
      </p>

      <div className="reason-tag">
        <strong>{language === 'mr' ? 'का? ' : 'Why? '}</strong>
        {item.why}
      </div>

      {item.technicalDetail && (
        <div style={{ marginTop: '6px' }}>
          <button
            type="button"
            className="quiet-link-btn"
            onClick={() => setShowTech(v => !v)}
            style={{ fontSize: '0.72rem', padding: '2px 0' }}
          >
            {showTech ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            <span>{showTech ? t('common.hideTechnical') : t('common.showTechnical')}</span>
          </button>
          {showTech && (
            <div
              className="font-mono"
              style={{
                marginTop: '6px',
                fontSize: '0.73rem',
                color: 'var(--text-secondary)',
                padding: '6px 10px',
                borderLeft: '2px solid var(--border-subtle)',
                background: 'var(--surface-overlay)',
                borderRadius: '0 var(--radius-xs) var(--radius-xs) 0',
              }}
            >
              {item.technicalDetail}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function formatDegree(deg: number): string {
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  return `${d}°${String(m).padStart(2, '0')}'`;
}

function formatPartSize(deg: number): string {
  const d = Math.floor(deg);
  const m = Math.round((deg - d) * 60);
  return `${d}°${String(m).padStart(2, '0')}'`;
}
