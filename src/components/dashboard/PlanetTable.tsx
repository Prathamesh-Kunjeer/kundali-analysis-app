import React, { useState } from 'react';
import type { KundaliChart, Planet } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import { usePlanetColors } from '../../utils/planetColors';
import { useLanguage } from '../../context/LanguageContext';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';
import { Table, Flame } from 'lucide-react';

interface Props { chart: KundaliChart; onSelectPlanet: (p: Planet) => void; }

const ALL_PLANETS: Planet[] = ['Ascendant','Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];

const DIGNITY_COLORS: Record<string, string> = {
  Exalted: 'var(--accent-fg)',
  Moolatrikona: 'var(--accent-fg)',
  OwnSign: 'var(--semantic-supportive-fg)',
  Friend: 'var(--semantic-supportive-fg)',
  GreatFriend: 'var(--semantic-supportive-fg)',
  Neutral: 'var(--text-secondary)',
  Enemy: 'var(--semantic-challenging-fg)',
  GreatEnemy: 'var(--semantic-challenging-fg)',
  Debilitated: 'var(--semantic-challenging-fg)',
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
    <div className="card fade-in" style={{ padding: 0, overflow: 'hidden' }}>
      <div
        className="card-header"
        style={{
          flexWrap: 'wrap',
          padding: '14px 20px',
          marginBottom: 0,
        }}
      >
        <span className="card-title">
          <Table size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
          <span>{isMr ? 'ग्रह स्थिती व सारणी' : 'Planetary Positions'}</span>
        </span>
        <div className="segmented-control" role="group" aria-label={isMr ? 'क्रमवारी' : 'Sort planets'}>
          {(['house','planet','strength'] as const).map(s => (
            <button
              key={s}
              type="button"
              className={`segmented-btn ${sortBy === s ? 'active' : ''}`}
              aria-pressed={sortBy === s}
              onClick={() => setSortBy(s)}
            >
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
              <th className="sticky-col-1" style={{ background: 'var(--surface-overlay)', paddingLeft: 20 }}>{isMr ? 'ग्रह' : 'Planet'}</th>
              <th>{isMr ? 'रास' : 'Sign'}</th>
              <th>{isMr ? 'भाव' : 'House'}</th>
              <th style={{ textAlign: 'right' }}>{isMr ? 'अंश' : 'Longitude'}</th>
              <th>{isMr ? 'नक्षत्र' : 'Nakshatra'}</th>
              <th style={{ textAlign: 'center' }}>{isMr ? 'चरण' : 'Pada'}</th>
              <th>{isMr ? 'अवस्था' : 'Dignity'}</th>
              <th>{isMr ? 'बळ' : 'Strength'}</th>
              <th>{isMr ? 'स्थिती' : 'Status'}</th>
              <th style={{ paddingRight: 20 }}>{isMr ? 'स्वरूप' : 'Role'}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(p => {
              const pos = planets[p];
              const analysis = planetAnalysis[p];
              if (!pos || !analysis) return null;
              const color = PLANET_COLORS[p] || 'var(--text-primary)';
              return (
                <tr
                  key={p}
                  style={{ cursor: 'pointer' }}
                  tabIndex={0}
                  onClick={() => onSelectPlanet(p)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectPlanet(p);
                    }
                  }}
                >
                  <td className="sticky-col-1" style={{ paddingLeft: 20 }}>
                    <div className="flex items-center gap-2">
                      <PlanetGlyph planet={p as any} size={14} color={color} />
                      <div>
                        <div style={{ fontWeight: 600, color, lineHeight: 1.25 }}>
                          {formatPlanet(p)}
                        </div>
                        <div className="text-muted sanskrit" style={{ fontSize: '0.68rem', lineHeight: 1.2 }}>
                          {isMr ? PLANET_LABELS[p].english : PLANET_LABELS[p].sanskrit}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td><span style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>{formatSign(pos.sign)}</span></td>
                  <td className="font-mono" style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {isMr ? `भाव ${pos.house}` : `H${pos.house}`}
                  </td>
                  <td className="font-mono" style={{ fontSize: '0.77rem', color: 'var(--text-primary)', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {pos.dmsString}
                  </td>
                  <td>
                    <div style={{ fontSize: '0.8rem', fontWeight: 500, whiteSpace: 'nowrap' }}>{pos.nakshatra.name}</div>
                    <div className="text-muted" style={{ fontSize: '0.69rem', whiteSpace: 'nowrap' }}>
                      {isMr ? 'स्वामी: ' : 'Lord: '}{formatPlanet(pos.nakshatra.lord)}
                    </div>
                  </td>
                  <td className="font-mono" style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {pos.nakshatraPosition.pada}
                  </td>
                  <td>
                    <span style={{ fontSize: '0.78rem', color: DIGNITY_COLORS[pos.dignity] || 'var(--text-primary)', fontWeight: 600, whiteSpace: 'nowrap' }}>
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
                  <td style={{ paddingRight: 20 }}>
                    <FunctionalBadge nature={analysis.functionalNature} isMr={isMr} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ padding: '10px 20px', borderTop: '1px solid var(--border-hairline)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
        {isMr
          ? 'ग्रहाचे सखोल परीक्षण पाहण्यासाठी कोणत्याही ओळीवर क्लिक करा. वर्गोत्तम = D1 आणि D9 मध्ये एकाच राशीत असलेला ग्रह.'
          : 'Select any row for deep planet analysis. Varg = Vargottama (identical sign in D1 and D9).'}
      </div>
    </div>
  );
}

function StrengthIndicator({ score, level, isMr }: { score: number; level: string; isMr: boolean }) {
  const color = level === 'Strong' ? 'var(--semantic-supportive-fg)' : level === 'Moderate' ? 'var(--accent-fg)' : 'var(--semantic-challenging-fg)';
  const label = isMr
    ? (level === 'Strong' ? 'बलवान' : level === 'Moderate' ? 'मध्यम' : 'कमजोर')
    : level;
  return (
    <div style={{ minWidth: 86 }}>
      <div className="flex justify-between" style={{ marginBottom: 3 }}>
        <span style={{ fontSize: '0.73rem', color, fontWeight: 600 }}>{label}</span>
        <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{score}</span>
      </div>
      <div className="strength-bar" style={{ height: 3, marginTop: 0 }}>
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
    <span className={`badge ${map[nature] || 'badge-subtle'}`} style={{ fontSize: '0.68rem' }}>
      {labelMap[nature] || nature}
    </span>
  );
}
