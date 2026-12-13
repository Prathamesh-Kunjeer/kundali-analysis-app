import React, { useState } from 'react';
import type { KundaliChart } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import { usePlanetColors } from '../../utils/planetColors';
import { useLanguage } from '../../context/LanguageContext';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';
import { ChevronDown, Clock } from 'lucide-react';

interface Props { chart: KundaliChart; }

export default function DashaTimeline({ chart }: Props) {
  const { language, formatPlanet } = useLanguage();
  const PLANET_COLORS = usePlanetColors();
  const [expanded, setExpanded] = useState<string | null>(chart.dasha.currentMahadasha?.planet || null);
  const [nowTs] = useState<number>(() => Date.now());
  const { dasha } = chart;
  const isMr = language === 'mr';

  const fmt = (d: Date) => {
    return new Date(d).toLocaleDateString(isMr ? 'mr-IN' : 'en-IN', { month: 'short', year: 'numeric' });
  };

  const fmtFull = (d: Date) => {
    return new Date(d).toLocaleDateString(isMr ? 'mr-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const durationLabel = (years: number): string => {
    let y = Math.floor(years);
    let m = Math.round((years - y) * 12);
    if (m === 12) {
      y += 1;
      m = 0;
    }
    if (isMr) {
      if (y === 0) return `${m} महिने`;
      if (m === 0) return `${y} वर्षे`;
      return `${y} वर्षे ${m} महिने`;
    }
    return `${y}y ${m}m`;
  };

  const allStart = dasha.mahadashas[0]?.startDate ? new Date(dasha.mahadashas[0].startDate).getTime() : 0;
  const allEnd   = dasha.mahadashas[dasha.mahadashas.length - 1]?.endDate
    ? new Date(dasha.mahadashas[dasha.mahadashas.length - 1].endDate).getTime() : 1;
  const totalSpan = Math.max(1, allEnd - allStart);

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Unified Hairline 4-Column Summary Strip */}
      <div className="kpi-strip">
        <div className="kpi-cell">
          <div className="kpi-label">{isMr ? 'जन्मनक्षत्र' : 'Janma Nakshatra'}</div>
          <div className="kpi-value">{chart.janmaNakshatra.name}</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">{isMr ? 'जन्मवेळचा महादशा स्वामी' : 'Starting Lord'}</div>
          <div className="kpi-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <PlanetGlyph planet={dasha.birthBalance.nakshatraLord} size={14} color={PLANET_COLORS[dasha.birthBalance.nakshatraLord]} />
            <span>{formatPlanet(dasha.birthBalance.nakshatraLord)}</span>
          </div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">{isMr ? 'जन्मवेळची दशा शिल्लक' : 'Balance at Birth'}</div>
          <div className="kpi-value font-mono" style={{ fontSize: '0.94rem' }}>
            {isMr
              ? `${dasha.birthBalance.balanceYears}व ${dasha.birthBalance.balanceMonths}म ${dasha.birthBalance.balanceDays}दि`
              : `${dasha.birthBalance.balanceYears}y ${dasha.birthBalance.balanceMonths}m ${dasha.birthBalance.balanceDays}d`}
          </div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-label">{isMr ? 'सध्याचा काळ (चालू दशा)' : 'Current Period'}</div>
          <div className="kpi-value" style={{ color: 'var(--accent-fg)' }}>
            {dasha.currentMahadasha ? `${formatPlanet(dasha.currentMahadasha.planet)} ${isMr ? 'महादशा' : 'Maha'}` : '—'}
          </div>
        </div>
      </div>

      {/* 120-Year Visual Timeline Strip */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: '12px', flexWrap: 'wrap', gap: '4px 12px' }}>
          <span className="card-title">
            <Clock size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
            <span>{isMr ? 'विंशोत्तरी महादशा कालरेषा (१२० वर्षे)' : '120-Year Vimshottari Timeline'}</span>
          </span>
          <span className="text-xs text-muted font-mono" style={{ whiteSpace: 'nowrap' }}>
            {dasha.mahadashas[0] ? fmt(dasha.mahadashas[0].startDate) : ''} — {dasha.mahadashas[dasha.mahadashas.length - 1] ? fmt(dasha.mahadashas[dasha.mahadashas.length - 1].endDate) : ''}
          </span>
        </div>

        <div style={{ display: 'flex', height: 24, borderRadius: 'var(--radius-xs)', overflow: 'hidden', border: '1px solid var(--border-subtle)', background: 'var(--surface-overlay)' }}>
          {dasha.mahadashas.map(maha => {
            const start = new Date(maha.startDate).getTime();
            const end   = new Date(maha.endDate).getTime();
            const widthPct = ((end - start) / totalSpan) * 100;
            const color = PLANET_COLORS[maha.planet] || 'var(--text-muted)';
            return (
              <button
                key={maha.planet}
                type="button"
                title={`${formatPlanet(maha.planet)}: ${fmt(maha.startDate)} → ${fmt(maha.endDate)}`}
                style={{
                  flex: `0 0 ${widthPct}%`,
                  background: maha.isCurrent ? 'var(--accent-fill)' : `${color}33`,
                  border: 'none',
                  borderRight: '1px solid var(--surface-raised)',
                  position: 'relative',
                  cursor: 'pointer',
                  padding: 0,
                  transition: 'opacity 0.15s ease',
                }}
                onClick={() => setExpanded(expanded === maha.planet ? null : maha.planet)}
              >
                {widthPct > 8 && (
                  <span style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    transform: 'translate(-50%,-50%)',
                    fontSize: '0.68rem',
                    color: maha.isCurrent ? 'var(--accent-on-fill)' : 'var(--text-primary)',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}>
                    {PLANET_LABELS[maha.planet].symbol}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex gap-3 mt-3" style={{ flexWrap: 'wrap' }}>
          {dasha.mahadashas.map(m => (
            <button
              key={m.planet}
              type="button"
              onClick={() => setExpanded(expanded === m.planet ? null : m.planet)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                fontSize: '0.73rem',
                fontFamily: 'var(--font-body)',
              }}
            >
              <span className="planet-dot" style={{ width: 6, height: 6, background: m.isCurrent ? 'var(--accent-fg)' : PLANET_COLORS[m.planet] }} />
              <span style={{ color: m.isCurrent ? 'var(--accent-fg)' : 'var(--text-muted)', fontWeight: m.isCurrent ? 600 : 500 }}>
                {formatPlanet(m.planet)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Unified Flat Hairline Mahadasha Accordion List */}
      <div className="dasha-accordion-list">
        {dasha.mahadashas.map(maha => {
          const color = PLANET_COLORS[maha.planet] || 'var(--text-primary)';
          const isExp = expanded === maha.planet;
          return (
            <div key={maha.planet} className={`dasha-accordion-item ${maha.isCurrent ? 'is-current' : ''}`}>
              <button
                type="button"
                className="accordion-trigger"
                aria-expanded={isExp}
                onClick={() => setExpanded(isExp ? null : maha.planet)}
              >
                <div className="flex items-center gap-3" style={{ minWidth: 0 }}>
                  <span style={{ width: 20, display: 'inline-grid', placeItems: 'center', flexShrink: 0 }}>
                    <PlanetGlyph planet={maha.planet} size={16} color={color} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.9rem', color: maha.isCurrent ? 'var(--accent-fg)' : 'var(--text-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span>{formatPlanet(maha.planet)} {isMr ? 'महादशा' : 'Mahadasha'}</span>
                      {maha.isCurrent && (
                        <span className="badge badge-gold" style={{ fontSize: '0.67rem' }}>
                          {isMr ? 'चालू' : 'Current'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted font-mono" style={{ marginTop: 2, fontSize: '0.74rem' }}>
                      {fmtFull(maha.startDate)} — {fmtFull(maha.endDate)} · {durationLabel(maha.durationYears)}
                    </div>
                  </div>
                </div>
                <ChevronDown
                  size={15}
                  strokeWidth={1.75}
                  color="var(--text-muted)"
                  style={{ transition: 'transform 0.18s ease', transform: isExp ? 'rotate(180deg)' : 'none', flexShrink: 0 }}
                />
              </button>

              {isExp && (
                <div className="accordion-body fade-in" style={{ padding: 0 }}>
                  <div style={{ padding: '10px 16px 6px', fontSize: '0.69rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                    {isMr ? 'अंतर्दशा (भुक्ती)' : 'Antardashas (Bhukti)'}
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th style={{ paddingLeft: 16 }}>{isMr ? 'अंतर्दशा स्वामी' : 'Antardasha Lord'}</th>
                          <th>{isMr ? 'सुरुवात' : 'Start'}</th>
                          <th>{isMr ? 'समाप्ती' : 'End'}</th>
                          <th style={{ textAlign: 'right' }}>{isMr ? 'कालावधी' : 'Duration'}</th>
                          <th style={{ paddingRight: 16, textAlign: 'right' }}>{isMr ? 'स्थिती' : 'Status'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {maha.antardasha.map(antar => (
                          <tr key={antar.planet} style={{ background: antar.isCurrent ? 'var(--brand-glow-subtle)' : undefined }}>
                            <td style={{ paddingLeft: 16 }}>
                              <span style={{ color: PLANET_COLORS[antar.planet], fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                                <PlanetGlyph planet={antar.planet} size={13} color={PLANET_COLORS[antar.planet]} />
                                <span>{formatPlanet(antar.planet)}</span>
                              </span>
                            </td>
                            <td className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{fmt(antar.startDate)}</td>
                            <td className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{fmt(antar.endDate)}</td>
                            <td className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textAlign: 'right', whiteSpace: 'nowrap' }}>{durationLabel(antar.durationYears)}</td>
                            <td style={{ paddingRight: 16, textAlign: 'right', whiteSpace: 'nowrap' }}>
                              {antar.isCurrent
                                ? <span className="badge badge-gold" style={{ fontSize: '0.67rem' }}>{isMr ? 'चालू' : 'Running'}</span>
                                : new Date(antar.endDate).getTime() < nowTs
                                  ? <span className="text-xs text-muted">{isMr ? 'मागील' : 'Past'}</span>
                                  : <span className="text-xs text-secondary">{isMr ? 'आगामी' : 'Upcoming'}</span>
                              }
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Flush Hairline Current Pratyantardasha Row */}
                  {maha.isCurrent && dasha.currentAntardasha && dasha.currentPratyantardasha && (
                    <div
                      style={{
                        borderTop: '1px solid var(--border-hairline)',
                        padding: '12px 16px',
                        background: 'var(--brand-glow-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <PlanetGlyph planet={dasha.currentPratyantardasha.planet} size={15} color={PLANET_COLORS[dasha.currentPratyantardasha.planet]} />
                        <div>
                          <div style={{ fontSize: '0.69rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent-fg)' }}>
                            {isMr ? 'सध्याची चालू प्रत्यंतर्दशा' : 'Current Pratyantardasha'}
                          </div>
                          <div style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                            {formatPlanet(dasha.currentPratyantardasha.planet)}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-muted" style={{ fontSize: '0.75rem' }}>
                        {fmtFull(dasha.currentPratyantardasha.startDate)} — {fmtFull(dasha.currentPratyantardasha.endDate)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
