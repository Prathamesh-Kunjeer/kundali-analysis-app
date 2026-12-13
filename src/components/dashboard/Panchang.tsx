import React from 'react';
import type { KundaliChart } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import { Flame, Calendar, Clock, Moon } from 'lucide-react';

interface Props { chart: KundaliChart; }

export default function Panchang({ chart }: Props) {
  const p = chart.panchang;
  const { birthData } = chart;

  return (
    <div className="fade-in">
      <div className="card mb-4" style={{ padding: '1.15rem 1.35rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <Flame size={18} color="var(--brand-400)" />
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Panchang</h2>
        </div>
        <p className="text-xs text-secondary tabular-nums" style={{ margin: '0.3rem 0 0' }}>
          Five-limbed almanac for <span className="font-mono">{birthData.dob} · {birthData.tob}</span> · {birthData.cityName}
        </p>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title mb-3" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Calendar size={15} color="var(--brand-400)" />
            <span>Five Limbs (Pañcāṅga)</span>
          </div>
          <div className="info-row">
            <span className="label">1. Vaar (Day)</span>
            <span className="value">{p.vaar.name} <span className="text-xs text-secondary">(Lord: {PLANET_LABELS[p.vaar.lord].english})</span></span>
          </div>
          <div className="info-row">
            <span className="label">2. Tithi (Lunar Day)</span>
            <div>
              <span className="value">{p.tithi.name}</span>
              <span className="text-xs text-muted ml-2">{p.tithi.paksha} Paksha #{p.tithi.number}</span>
            </div>
          </div>
          <div className="info-row">
            <span className="label">3. Nakshatra</span>
            <div>
              <span className="value">{p.nakshatra.nakshatra.name}</span>
              <span className="text-xs text-muted ml-2">Pada {p.nakshatra.pada} · Lord: {PLANET_LABELS[p.nakshatra.nakshatra.lord].english}</span>
            </div>
          </div>
          <div className="info-row">
            <span className="label">4. Yoga</span>
            <div>
              <span className="value">{p.yoga.name}</span>
              <span className={`badge ml-2 ${p.yoga.isAuspicious ? 'badge-teal' : 'badge-crimson'}`} style={{ fontSize: '0.65rem' }}>
                {p.yoga.isAuspicious ? 'Auspicious' : 'Inauspicious'}
              </span>
            </div>
          </div>
          <div className="info-row">
            <span className="label">5. Karana</span>
            <span className="value">{p.karana.name}</span>
          </div>
        </div>

        <div className="card">
          <div className="card-title mb-3" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Clock size={15} color="var(--brand-400)" />
            <span>Muhurtas & Timings</span>
          </div>
          <div className="info-row">
            <span className="label">Ayanamsha (Lahiri)</span>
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
            <span className="value">{p.tithi.paksha === 'Shukla' ? 'Shukla (Waxing Moon)' : 'Krishna (Waning Moon)'}</span>
          </div>
          <div className="info-row">
            <span className="label">Birth Place Coordinates</span>
            <span className="value font-mono">{birthData.latitude.toFixed(4)}°N, {birthData.longitude.toFixed(4)}°E</span>
          </div>
          <div className="info-row">
            <span className="label">UTC Offset</span>
            <span className="value font-mono">UTC{birthData.timezone >= 0 ? '+' : ''}{birthData.timezone}</span>
          </div>
        </div>
      </div>

      {/* Tithi details */}
      <div className="card mt-4">
        <div className="card-title mb-3" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <Moon size={15} color="var(--brand-400)" />
          <span>Tithi & Paksha Significance</span>
        </div>
        <p className="text-sm" style={{ lineHeight: 1.7 }}>
          {p.tithi.paksha === 'Shukla'
            ? `The native was born in Shukla Paksha (waxing Moon). Shukla Paksha births are considered naturally auspicious — the lunar energy is building and is associated with growth, vitality, and an outward, social nature. ${p.tithi.name} Tithi governs specific qualities: auspicious for new beginnings and religious work.`
            : `The native was born in Krishna Paksha (waning Moon). Krishna Paksha births are associated with an introspective nature, spiritual depth, and a preference for inner development over external show. The waning Moon can indicate a strong connection to past lives and spiritual inheritance.`
          }
        </p>
      </div>
    </div>
  );
}
