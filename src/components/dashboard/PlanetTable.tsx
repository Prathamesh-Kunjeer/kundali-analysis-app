import React, { useState } from 'react';
import type { KundaliChart, Planet, PlanetAnalysis } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import { usePlanetColors } from '../../utils/planetColors';
import { useLanguage } from '../../context/LanguageContext';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';
import { Table, Flame } from 'lucide-react';

interface Props { chart: KundaliChart; onSelectPlanet: (p: Planet) => void; }

const ALL_PLANETS: Planet[] = ['Ascendant','Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];

const DIGNITY_COLORS: Record<string, string> = {
  Exalted:'var(--dignity-exalted, #ffd700)',
  Moolatrikona:'var(--brand-300)',
  OwnSign:'var(--semantic-supportive-fg)',
  Friend:'#81c784',
  GreatFriend:'#66bb6a',
  Neutral:'var(--text-secondary)',
  Enemy:'#ef9a9a',
  GreatEnemy:'#e57373',
  Debilitated:'var(--semantic-challenging-fg)',
};

export default function PlanetTable({ chart, onSelectPlanet }: Props) {
  const { language, formatPlanet, formatSign, formatDignity } = useLanguage();
  const PLANET_COLORS = usePlanetColors();
  const [sortBy, setSortBy] = useState<'house' | 'planet' | 'strength'>('house');
  const { planetAnalysis, planets } = chart;
  const isMr = language === 'mr';

  const sorted = [...ALL_PLANETS].sort((a, b) => {
    if (sortBy === 'house') return (planets[a]?.house || 0) - (planets[b]?.house || 0);
    if (sortBy === 'strength') return (planetAnalysis[b]?.strengthScore || 0) - (planetAnalysis[a]?.strengthScore || 0);
    return a.localeCompare(b);
  });

  return (
    <div className="card fade-in">
      <div className="card-header">
        <span className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
          <Table size={16} color="var(--brand-400)" />
          <span>{isMr ? 'ग्रह स्थिती व सारणी' : 'Planetary Positions'}</span>
        </span>
        <div className="flex gap-2">
          {(['house','planet','strength'] as const).map(s => (
            <button key={s} className={`btn ${sortBy === s ? 'btn-secondary' : 'btn-ghost'}`}
              style={{ padding: '0.25rem 0.75rem', fontSize: '0.72rem' }}
              onClick={() => setSortBy(s)}>
              {s === 'house'
                ? (isMr ? 'भावानुसार' : 'By House')
                : s === 'planet'
                ? (isMr ? 'नावानुसार' : 'Alphabetical')
                : (isMr ? 'बळानुसार' : 'By Strength')}
            </button>
          ))}
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>{isMr ? 'ग्रह' : 'Planet'}</th>
              <th>{isMr ? 'रास' : 'Sign'}</th>
              <th>{isMr ? 'भाव' : 'House'}</th>
              <th>{isMr ? 'अंश' : 'Degree'}</th>
              <th>{isMr ? 'नक्षत्र' : 'Nakshatra'}</th>
              <th style={{ textAlign: 'center' }}>{isMr ? 'चरण' : 'Pada'}</th>
              <th>{isMr ? 'अवस्था' : 'Dignity'}</th>
              <th>{isMr ? 'बळ' : 'Strength'}</th>
              <th>{isMr ? 'स्थिती' : 'Status'}</th>
              <th>{isMr ? 'स्वरूप' : 'Role'}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(p => {
              const pos = planets[p];
              const analysis = planetAnalysis[p];
              if (!pos || !analysis) return null;
              const color = PLANET_COLORS[p] || 'var(--text-primary)';
              return (
                <tr key={p} style={{ cursor: 'pointer' }} onClick={() => onSelectPlanet(p)}>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="planet-dot" style={{ background: color }} />
                      <div>
                        <div style={{ fontWeight: 600, color, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          <PlanetGlyph planet={p as any} size={14} color={color} />
                          <span>{formatPlanet(p)}</span>
                        </div>
                        <div className="text-xs text-muted sanskrit">
                          {isMr ? PLANET_LABELS[p].english : PLANET_LABELS[p].sanskrit}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td><span style={{ fontWeight: 500 }}>{formatSign(pos.sign)}</span></td>
                  <td>
                    <span className="badge badge-gold" style={{ fontSize: '0.75rem' }}>
                      {isMr ? `भाव ${pos.house}` : `H${pos.house}`}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{pos.dmsString}</td>
                  <td>
                    <div style={{ fontSize: '0.8rem' }}>{pos.nakshatra.name}</div>
                    <div className="text-xs text-muted">
                      {isMr ? 'स्वामी: ' : 'Lord: '}{formatPlanet(pos.nakshatra.lord)}
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className="badge badge-subtle">{pos.nakshatraPosition.pada}</span>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.8rem', color: DIGNITY_COLORS[pos.dignity] || 'var(--text-primary)', fontWeight: 600 }}>
                      {formatDignity(pos.dignity)}
                    </span>
                  </td>
                  <td>
                    <StrengthIndicator score={analysis.strengthScore} level={analysis.strengthLevel} isMr={isMr} />
                  </td>
                  <td>
                    <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                      {pos.isRetrograde && (
                        <span className="badge badge-violet" style={{ fontSize: '0.65rem' }}>
                          {isMr ? 'वक्री' : '℞'}
                        </span>
                      )}
                      {pos.isCombust && (
                        <span className="badge badge-crimson inline-flex items-center gap-0.5" style={{ fontSize: '0.65rem' }}>
                          <Flame size={10} />
                          <span>{isMr ? 'अस्त' : 'Combust'}</span>
                        </span>
                      )}
                      {analysis.isVargottama && (
                        <span className="badge badge-gold" style={{ fontSize: '0.65rem' }}>
                          {isMr ? 'वर्गोत्तम' : 'Varg'}
                        </span>
                      )}
                      {analysis.isAfflicted && (
                        <span className="badge badge-crimson" style={{ fontSize: '0.65rem' }}>
                          {isMr ? 'पीडित' : 'Aff'}
                        </span>
                      )}
                      {!pos.isRetrograde && !pos.isCombust && !analysis.isAfflicted && (
                        <span className="badge badge-teal" style={{ fontSize: '0.65rem' }}>
                          {isMr ? 'स्पष्ट' : 'Clear'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <FunctionalBadge nature={analysis.functionalNature} isMr={isMr} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted mt-3">
        {isMr
          ? 'ग्रहाचे सखोल परीक्षण पाहण्यासाठी कोणत्याही ओळीवर क्लिक करा. वर्गोत्तम = D1 आणि D9 मध्ये एकाच राशीत असलेला ग्रह.'
          : 'Click any row for a detailed planet analysis. Varg = Vargottama (same sign in D1 and D9).'}
      </p>
    </div>
  );
}

function StrengthIndicator({ score, level, isMr }: { score: number; level: string; isMr: boolean }) {
  const color = level === 'Strong' ? 'var(--semantic-supportive-fg)' : level === 'Moderate' ? 'var(--brand-400)' : 'var(--semantic-challenging-fg)';
  const label = isMr
    ? (level === 'Strong' ? 'बलवान' : level === 'Moderate' ? 'मध्यम' : 'कमजोर')
    : level;
  return (
    <div style={{ minWidth: 90 }}>
      <div className="flex justify-between" style={{ marginBottom: 2 }}>
        <span style={{ fontSize: '0.72rem', color, fontWeight: 600 }}>{label}</span>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{score}</span>
      </div>
      <div className="strength-bar">
        <div className="strength-fill" style={{ width: `${score}%`, background: color }} />
      </div>
    </div>
  );
}

function FunctionalBadge({ nature, isMr }: { nature: string; isMr: boolean }) {
  const map: Record<string, string> = {
    Yogakaraka: 'badge-gold',
    Benefic: 'badge-teal',
    Malefic: 'badge-crimson',
    Neutral: 'badge-subtle',
  };
  const labelMap: Record<string, string> = {
    Yogakaraka: isMr ? 'योगकारक' : 'Yogakaraka',
    Benefic: isMr ? 'शुभ' : 'Benefic',
    Malefic: isMr ? 'क्रूर/अशुभ' : 'Malefic',
    Neutral: isMr ? 'सम' : 'Neutral',
  };
  return (
    <span className={`badge ${map[nature] || 'badge-subtle'}`} style={{ fontSize: '0.7rem' }}>
      {labelMap[nature] || nature}
    </span>
  );
}
