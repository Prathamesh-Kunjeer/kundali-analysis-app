import React from 'react';
import type { KundaliChart } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import { Calendar, Clock, Moon, Compass } from 'lucide-react';

interface Props { chart: KundaliChart; }

export default function Panchang({ chart }: Props) {
  const p = chart.panchang;
  const { birthData } = chart;

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Clean Editorial Header */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Compass size={16} strokeWidth={1.75} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Panchang
            </h2>
          </div>
          <div className="font-mono text-xs text-muted">
            {birthData.dob} · {birthData.tob} · {birthData.cityName}
          </div>
        </div>
      </div>

      {/* Two-Column Almanac Tables */}
      <div className="grid-2" style={{ gap: '16px' }}>
        <div className="card">
          <div className="card-header" style={{ marginBottom: '8px' }}>
            <span className="card-title">
              <Calendar size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span>Five Limbs (Pañcāṅga)</span>
            </span>
          </div>
          <div className="info-row">
            <span className="label">1. Vaar (Day)</span>
            <span className="value">
              {p.vaar.name} <span className="text-xs text-muted">({PLANET_LABELS[p.vaar.lord].english})</span>
            </span>
          </div>
          <div className="info-row">
            <span className="label">2. Tithi (Lunar Day)</span>
            <span className="value">
              {p.tithi.name} <span className="font-mono text-xs text-muted">· {p.tithi.paksha} #{p.tithi.number}</span>
            </span>
          </div>
          <div className="info-row">
            <span className="label">3. Nakshatra</span>
            <span className="value">
              {p.nakshatra.nakshatra.name} <span className="font-mono text-xs text-muted">· P{p.nakshatra.pada} ({PLANET_LABELS[p.nakshatra.nakshatra.lord].english})</span>
            </span>
          </div>
          <div className="info-row">
            <span className="label">4. Yoga</span>
            <span className="value" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span>{p.yoga.name}</span>
              <span className={`badge ${p.yoga.isAuspicious ? 'badge-supportive' : 'badge-challenging'}`} style={{ fontSize: '0.64rem' }}>
                {p.yoga.isAuspicious ? 'Auspicious' : 'Inauspicious'}
              </span>
            </span>
          </div>
          <div className="info-row">
            <span className="label">5. Karana</span>
            <span className="value">{p.karana.name}</span>
          </div>
        </div>

        <div className="card">
          <div className="card-header" style={{ marginBottom: '8px' }}>
            <span className="card-title">
              <Clock size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span>Muhurtas & Ephemeris</span>
            </span>
          </div>
          <div className="info-row">
            <span className="label">Lahiri Ayanamsha</span>
            <span className="value font-mono">{p.ayanamsha.toFixed(6)}°</span>
          </div>
          <div className="info-row">
            <span className="label">Rahu Kaal (approx)</span>
            <span className="value font-mono" style={{ color: 'var(--semantic-challenging-fg)' }}>{p.rahuKaal}</span>
          </div>
          <div className="info-row">
            <span className="label">Abhijit Muhurat</span>
            <span className="value font-mono" style={{ color: 'var(--semantic-supportive-fg)' }}>{p.abhijitMuhurat}</span>
          </div>
          <div className="info-row">
            <span className="label">Paksha</span>
            <span className="value">{p.tithi.paksha === 'Shukla' ? 'Shukla (Waxing)' : 'Krishna (Waning)'}</span>
          </div>
          <div className="info-row">
            <span className="label">Coordinates</span>
            <span className="value font-mono">{birthData.latitude.toFixed(4)}°N, {birthData.longitude.toFixed(4)}°E</span>
          </div>
          <div className="info-row">
            <span className="label">UTC Offset</span>
            <span className="value font-mono">UTC{birthData.timezone >= 0 ? '+' : ''}{birthData.timezone}</span>
          </div>
        </div>
      </div>

      {/* Tithi & Paksha Editorial Note */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: '10px' }}>
          <span className="card-title">
            <Moon size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
            <span>Tithi & Paksha Significance</span>
          </span>
          <span className="font-mono text-xs text-muted">{p.tithi.paksha} Paksha</span>
        </div>
        <div className="editorial-callout">
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            {p.tithi.paksha === 'Shukla'
              ? `Born in Shukla Paksha (waxing Moon). Shukla Paksha births are traditionally associated with building lunar energy, vitality, growth, and an outward disposition. ${p.tithi.name} Tithi governs new beginnings and Dharmic initiatives.`
              : `Born in Krishna Paksha (waning Moon). Krishna Paksha births are traditionally associated with introspection, spiritual depth, and quiet inner refinement rather than external display.`
            }
          </p>
        </div>
      </div>
    </div>
  );
}
