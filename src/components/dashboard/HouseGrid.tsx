import React, { useState } from 'react';
import type { KundaliChart, Planet } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import { usePlanetColors } from '../../utils/planetColors';
import { useLanguage } from '../../context/LanguageContext';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';
import { Landmark, BookOpen, Flame } from 'lucide-react';

interface Props { chart: KundaliChart; }

const MARATHI_HOUSE_SIGNIFICANCE: Record<number, { name: string; desc: string }> = {
  1:  { name: 'तनु भाव (लग्न)', desc: 'शारीरिक रचना, व्यक्तिमत्त्व, आरोग्य, स्वभाव आणि एकंदर जीवनदृष्टी.' },
  2:  { name: 'धन भाव', desc: 'संचित संपत्ती, कुटुंब, वाणी, प्राथमिक शिक्षण आणि खाण्यापिण्याच्या सवयी.' },
  3:  { name: 'सहज / पराक्रम भाव', desc: 'लहान भावंडे, धैर्य, संवाद कौशल्य, धाडस आणि स्वतःचे प्रयत्न.' },
  4:  { name: 'सुख / मातृ भाव', desc: 'माता, मनःशांती, घर, वाहन, स्थावर मालमत्ता आणि कौटुंबिक आनंद.' },
  5:  { name: 'पुत्र / संतान भाव', desc: 'बुद्धिमत्ता, विद्या, संतती, पूर्वपुण्य, सर्जनशीलता आणि सट्टेबाजी.' },
  6:  { name: 'रिपु / रोग भाव', desc: 'आजारपण, शत्रू, कर्ज, विवाद, स्पर्धा आणि दैनंदिन सेवाकर्म.' },
  7:  { name: 'जाया / कलत्र भाव', desc: 'विवाह, जोडीदार, व्यावसायिक भागीदारी, सामाजिक संबंध आणि प्रवास.' },
  8:  { name: 'आयुष्य / रंध्र भाव', desc: 'दीर्घायुष्य, गूढ विद्या, गुप्त गोष्टी, अचानक होणारे आर्थिक बदल व संकट.' },
  9:  { name: 'भाग्य / धर्म भाव', desc: 'भाग्य, धर्म, पिता, उच्च शिक्षण, तीर्थयात्रा आणि गुरुंची कृपा.' },
  10: { name: 'कर्म भाव', desc: 'करिअर, व्यवसाय, सामाजिक प्रतिष्ठा, अधिकार, शासकीय लाभ आणि कर्तव्य.' },
  11: { name: 'लाभ / आय भाव', desc: 'आर्थिक लाभ, मित्रमंडळी, इच्छापूर्ती, मोठी भावंडे आणि व्यावसायिक नफा.' },
  12: { name: 'व्यय भाव', desc: 'खर्च, परदेशगमन, ध्यान, मोक्ष, झोप, एकांत आणि त्याग.' },
};

export default function HouseGrid({ chart }: Props) {
  const { language, formatPlanet, formatSign, formatDignity } = useLanguage();
  const PLANET_COLORS = usePlanetColors();
  const [selectedHouse, setSelectedHouse] = useState<number | null>(null);
  const { houses, planets, planetAnalysis } = chart;
  const isMr = language === 'mr';

  const selected = selectedHouse !== null ? houses[selectedHouse - 1] : null;

  const getTypeLabels = (h: typeof houses[0]) => {
    const list: string[] = [];
    if (h.isKendra) list.push(isMr ? 'केंद्र' : 'Kendra');
    if (h.isTrikona) list.push(isMr ? 'त्रिकोण' : 'Trikona');
    if (h.isDusthana) list.push(isMr ? 'दुस्थान' : 'Dusthana');
    if (h.isUpachaya) list.push(isMr ? 'उपचय' : 'Upachaya');
    return list.length > 0 ? list.join(' / ') : (isMr ? 'सामान्य' : 'Neutral');
  };

  return (
    <div className="fade-in">
      <div className="grid-2" style={{ gap: '1.25rem' }}>
        {/* House Grid */}
        <div className="card">
          <div className="card-header">
            <span className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Landmark size={16} color="var(--brand-400)" />
              <span>{isMr ? '१२ भाव (स्थाने)' : '12 Bhavas'}</span>
            </span>
            <span className="text-xs text-muted">
              {isMr ? 'तपशील पाहण्यासाठी भावावर क्लिक करा' : 'Click house to inspect'}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
            {houses.map(house => {
              const isSelected = selectedHouse === house.number;
              const hasKendra  = house.isKendra;
              const hasTrikona = house.isTrikona;
              const hasDusthana= house.isDusthana;
              const accent = hasKendra && hasTrikona
                ? 'var(--brand-glow)'
                : hasKendra   ? 'rgba(38,166,154,0.1)'
                : hasTrikona  ? 'rgba(212,160,23,0.1)'
                : hasDusthana ? 'rgba(198,40,40,0.08)'
                : 'transparent';

              return (
                <div
                  key={house.number}
                  onClick={() => setSelectedHouse(isSelected ? null : house.number)}
                  style={{
                    background: isSelected ? 'var(--brand-glow)' : accent,
                    border: `1px solid ${isSelected ? 'var(--brand-400)' : 'var(--border-subtle)'}`,
                    borderRadius: 'var(--radius-md)',
                    padding: '0.6rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    minHeight: 90,
                  }}
                >
                  <div className="flex justify-between items-center" style={{ marginBottom: 4 }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                      {isMr ? `भाव ${house.number}` : `H${house.number}`}
                    </span>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {formatSign(house.sign).substring(0, 3)}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <span>{isMr ? 'स्वामी: ' : 'Lord: '}</span>
                    <span style={{ color: PLANET_COLORS[house.lord], fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                      <PlanetGlyph planet={house.lord} size={11} color={PLANET_COLORS[house.lord]} />
                      <span>{formatPlanet(house.lord)}</span>
                    </span>
                  </div>
                  <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                    {house.planets.map(p => (
                      <span key={p} style={{
                        fontSize: '0.75rem', fontWeight: 700,
                        color: PLANET_COLORS[p] || 'var(--text-primary)',
                        padding: '1px 5px',
                        background: (PLANET_COLORS[p] || '#ffffff') + '18',
                        borderRadius: 3,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}>
                        <PlanetGlyph planet={p} size={12} color={PLANET_COLORS[p]} />
                        <span>{formatPlanet(p)}</span>
                      </span>
                    ))}
                    {house.planets.length === 0 && (
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                        {isMr ? 'रिक्त' : 'Empty'}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1 mt-1" style={{ flexWrap: 'wrap' }}>
                    {house.isKendra && house.isTrikona && (
                      <span style={{ fontSize: '0.58rem', color: 'var(--brand-400)', fontWeight: 700 }}>
                        {isMr ? 'केंद्र+त्रिकोण' : 'K+T'}
                      </span>
                    )}
                    {house.isKendra && !house.isTrikona && (
                      <span style={{ fontSize: '0.58rem', color: 'var(--semantic-supportive-fg)', fontWeight: 600 }}>
                        {isMr ? 'केंद्र' : 'Kendra'}
                      </span>
                    )}
                    {house.isTrikona && !house.isKendra && (
                      <span style={{ fontSize: '0.58rem', color: 'var(--brand-400)', fontWeight: 600 }}>
                        {isMr ? 'त्रिकोण' : 'Trikona'}
                      </span>
                    )}
                    {house.isDusthana && (
                      <span style={{ fontSize: '0.58rem', color: 'var(--semantic-challenging-fg)', fontWeight: 600 }}>
                        {isMr ? 'दुस्थान' : 'Dusthana'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex gap-3 mt-3" style={{ fontSize: '0.7rem', flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--semantic-supportive-fg)' }}>■ {isMr ? 'केंद्र भाव (१, ४, ७, १०)' : 'Kendra (1, 4, 7, 10)'}</span>
            <span style={{ color: 'var(--brand-400)' }}>■ {isMr ? 'त्रिकोण भाव (१, ५, ९)' : 'Trikona (1, 5, 9)'}</span>
            <span style={{ color: 'var(--semantic-challenging-fg)' }}>■ {isMr ? 'दुस्थान भाव (६, ८, १२)' : 'Dusthana (6, 8, 12)'}</span>
            <span style={{ color: 'var(--brand-400)' }}>■ {isMr ? 'केंद्र+त्रिकोण (१ ले भाव)' : 'K+T (1st house)'}</span>
          </div>
        </div>

        {/* House Detail Panel */}
        <div className="card">
          <div className="card-header">
            <span className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <BookOpen size={16} color="var(--brand-400)" />
              <span>
                {selected
                  ? (isMr
                      ? `भाव ${selected.number} — ${MARATHI_HOUSE_SIGNIFICANCE[selected.number]?.name || selected.sanskritName}`
                      : `House ${selected.number} — ${selected.sanskritName}`)
                  : (isMr ? 'भाव सखोल विश्लेषण' : 'House Inspector')}
              </span>
            </span>
          </div>

          {!selected ? (
            <div className="empty-state" style={{ padding: '2rem 1rem', textAlign: 'center' }}>
              <div className="empty-icon" style={{ display: 'grid', placeItems: 'center', margin: '0 auto 0.75rem' }}>
                <Landmark size={40} strokeWidth={1.25} color="var(--text-muted)" />
              </div>
              <p>
                {isMr
                  ? 'तपशील पाहण्यासाठी डावीकडील कोणत्याही भावावर क्लिक करा.'
                  : 'Click any house in the grid to inspect its details.'}
              </p>
            </div>
          ) : (
            <div className="fade-in">
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', color: 'var(--brand-400)', fontWeight: 700, marginBottom: 4 }}>
                  {formatSign(selected.sign)}
                </div>
                <p className="text-xs text-secondary editorial-text">
                  {isMr
                    ? MARATHI_HOUSE_SIGNIFICANCE[selected.number]?.desc || selected.significance
                    : selected.significance}
                </p>
              </div>

              <div className="info-row">
                <span className="label">{isMr ? 'राशी स्वामी' : 'Sign Lord'}</span>
                <span className="value" style={{ color: PLANET_COLORS[selected.lord], fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <PlanetGlyph planet={selected.lord} size={13} color={PLANET_COLORS[selected.lord]} />
                  <span>{formatPlanet(selected.lord)}</span>
                </span>
              </div>
              <div className="info-row">
                <span className="label">{isMr ? 'भावाचा प्रकार' : 'Type'}</span>
                <span className="value">{getTypeLabels(selected)}</span>
              </div>

              <div className="divider" />

              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontWeight: 700, letterSpacing: '0.04em' }}>
                {isMr ? 'या भावात बसलेले ग्रह' : 'OCCUPYING PLANETS'}
              </div>

              {selected.planets.length === 0 ? (
                <p className="text-sm text-muted">
                  {isMr ? 'या भावात कोणताही ग्रह नाही (हा रिक्त भाव आहे).' : 'No planets occupy this house.'}
                </p>
              ) : selected.planets.map(p => {
                const pos = planets[p];
                const analysis = planetAnalysis[p];
                return (
                  <div key={p} style={{
                    background: 'var(--surface-overlay)', border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)', padding: '0.75rem', marginBottom: '0.5rem'
                  }}>
                    <div className="flex justify-between items-center mb-2">
                      <span style={{ color: PLANET_COLORS[p], fontWeight: 700, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <PlanetGlyph planet={p} size={14} color={PLANET_COLORS[p]} />
                        <span>{formatPlanet(p)}</span>
                      </span>
                      <div className="flex gap-1">
                        {pos.isRetrograde && (
                          <span className="badge badge-violet" style={{ fontSize: '0.65rem' }}>
                            {isMr ? '℞ वक्री' : '℞ Retro'}
                          </span>
                        )}
                        {pos.isCombust && (
                          <span className="badge badge-crimson" style={{ fontSize: '0.65rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Flame size={10} />
                            <span>{isMr ? 'अस्त' : 'Combust'}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="grid-2" style={{ gap: '0.25rem' }}>
                      <div className="text-xs text-muted">{isMr ? 'रास:' : 'Sign:'} <span style={{ color: 'var(--text-primary)' }}>{formatSign(pos.sign)}</span></div>
                      <div className="text-xs text-muted">{isMr ? 'अंश:' : 'Degree:'} <span style={{ color: 'var(--text-primary)' }}>{pos.dmsString}</span></div>
                      <div className="text-xs text-muted">{isMr ? 'नक्षत्र:' : 'Nakshatra:'} <span style={{ color: 'var(--text-primary)' }}>{pos.nakshatra.name}</span></div>
                      <div className="text-xs text-muted">{isMr ? 'स्थिती:' : 'Dignity:'} <span style={{ color: 'var(--text-primary)' }}>{formatDignity(pos.dignity)}</span></div>
                    </div>
                    {analysis && (
                      <div className="flex gap-2 mt-2">
                        <span className="text-xs text-muted">{isMr ? 'बळ:' : 'Strength:'}</span>
                        <div className="strength-bar" style={{ flex: 1 }}>
                          <div className="strength-fill" style={{ width: `${analysis.strengthScore}%`, background: analysis.strengthLevel === 'Strong' ? 'var(--semantic-supportive-fg)' : analysis.strengthLevel === 'Moderate' ? 'var(--brand-400)' : 'var(--semantic-challenging-fg)' }} />
                        </div>
                        <span className="text-xs text-muted">{analysis.strengthScore}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
