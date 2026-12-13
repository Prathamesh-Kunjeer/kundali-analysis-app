import React, { useState } from 'react';
import type { KundaliChart } from '../../core/models';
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
      <div className="grid-desktop-2" style={{ gap: '20px' }}>
        {/* 12 Bhavas Flush Hairline Matrix */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">
              <Landmark size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span>{isMr ? '१२ भाव (स्थाने)' : '12 Bhavas'}</span>
            </span>
            <span className="text-xs text-muted">
              {isMr ? 'तपशील पाहण्यासाठी भावावर क्लिक करा' : 'Select house'}
            </span>
          </div>

          <div className="bhava-grid">
            {houses.map(house => {
              const isSelected = selectedHouse === house.number;
              return (
                <button
                  type="button"
                  key={house.number}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedHouse(isSelected ? null : house.number)}
                  className={`bhava-cell ${isSelected ? 'selected' : ''}`}
                >
                  <div>
                    <div className="flex justify-between items-center" style={{ marginBottom: 4 }}>
                      <span className="font-mono" style={{ fontSize: '0.73rem', color: isSelected ? 'var(--accent-fg)' : 'var(--text-muted)', fontWeight: 600 }}>
                        {isMr ? `भाव ${house.number}` : `H${house.number}`}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                        {formatSign(house.sign).substring(0, 3)}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.69rem', color: 'var(--text-muted)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span>{isMr ? 'स्वामी:' : 'Lord:'}</span>
                      <span style={{ color: PLANET_COLORS[house.lord], fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <PlanetGlyph planet={house.lord} size={11} color={PLANET_COLORS[house.lord]} />
                        <span>{formatPlanet(house.lord)}</span>
                      </span>
                    </div>
                    <div className="flex gap-1.5" style={{ flexWrap: 'wrap' }}>
                      {house.planets.map(p => (
                        <span
                          key={p}
                          style={{
                            fontSize: '0.73rem',
                            fontWeight: 600,
                            color: PLANET_COLORS[p] || 'var(--text-primary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <PlanetGlyph planet={p} size={11} color={PLANET_COLORS[p]} />
                          <span>{formatPlanet(p)}</span>
                        </span>
                      ))}
                      {house.planets.length === 0 && (
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>—</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                    {house.isKendra && house.isTrikona && (
                      <span style={{ fontSize: '0.64rem', color: 'var(--accent-fg)', fontWeight: 600 }}>
                        {isMr ? 'केंद्र+त्रिकोण' : 'K+T'}
                      </span>
                    )}
                    {house.isKendra && !house.isTrikona && (
                      <span style={{ fontSize: '0.64rem', color: 'var(--semantic-supportive-fg)', fontWeight: 600 }}>
                        {isMr ? 'केंद्र' : 'Kendra'}
                      </span>
                    )}
                    {house.isTrikona && !house.isKendra && (
                      <span style={{ fontSize: '0.64rem', color: 'var(--accent-fg)', fontWeight: 600 }}>
                        {isMr ? 'त्रिकोण' : 'Trikona'}
                      </span>
                    )}
                    {house.isDusthana && (
                      <span style={{ fontSize: '0.64rem', color: 'var(--semantic-challenging-fg)', fontWeight: 600 }}>
                        {isMr ? 'दुस्थान' : 'Dusthana'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex gap-3 mt-3" style={{ fontSize: '0.72rem', flexWrap: 'wrap', color: 'var(--text-muted)' }}>
            <span style={{ color: 'var(--semantic-supportive-fg)' }}>Kendra (1, 4, 7, 10)</span>
            <span className="meta-sep" aria-hidden="true">·</span>
            <span style={{ color: 'var(--accent-fg)' }}>Trikona (1, 5, 9)</span>
            <span className="meta-sep" aria-hidden="true">·</span>
            <span style={{ color: 'var(--semantic-challenging-fg)' }}>Dusthana (6, 8, 12)</span>
          </div>
        </div>

        {/* House Detail Panel */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">
              <BookOpen size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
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
            <div className="empty-state" style={{ padding: '44px 16px' }}>
              <Landmark size={22} strokeWidth={1.5} style={{ color: 'var(--text-muted)', margin: '0 auto 10px', display: 'block' }} />
              <h3>{isMr ? 'भाव निवडा' : 'Select a House'}</h3>
              <p>
                {isMr
                  ? 'तपशील पाहण्यासाठी डावीकडील कोणत्याही भावावर क्लिक करा.'
                  : 'Select any house in the matrix to inspect its sign lord, occupants, and classical significations.'}
              </p>
            </div>
          ) : (
            <div className="fade-in">
              <div style={{ marginBottom: '14px' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', color: 'var(--accent-fg)', fontWeight: 700, marginBottom: 4 }}>
                  {formatSign(selected.sign)}
                </div>
                <p className="text-xs text-secondary editorial-text" style={{ lineHeight: 1.58 }}>
                  {isMr
                    ? MARATHI_HOUSE_SIGNIFICANCE[selected.number]?.desc || selected.significance
                    : selected.significance}
                </p>
              </div>

              <div className="info-row">
                <span className="label">{isMr ? 'राशी स्वामी' : 'Sign Lord'}</span>
                <span className="value" style={{ color: PLANET_COLORS[selected.lord], fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <PlanetGlyph planet={selected.lord} size={13} color={PLANET_COLORS[selected.lord]} />
                  <span>{formatPlanet(selected.lord)}</span>
                </span>
              </div>
              <div className="info-row">
                <span className="label">{isMr ? 'भावाचा प्रकार' : 'Classification'}</span>
                <span className="value">{getTypeLabels(selected)}</span>
              </div>

              <div style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginTop: '18px', paddingBottom: '8px', borderBottom: '1px solid var(--border-hairline)' }}>
                {isMr ? 'या भावात बसलेले ग्रह' : 'Occupying Planets'}
              </div>

              {selected.planets.length === 0 ? (
                <p className="text-sm text-muted" style={{ paddingTop: '12px' }}>
                  {isMr ? 'या भावात कोणताही ग्रह नाही (हा रिक्त भाव आहे).' : 'No planets occupy this house.'}
                </p>
              ) : (
                <div>
                  {selected.planets.map(p => {
                    const pos = planets[p];
                    const analysis = planetAnalysis[p];
                    return (
                      <div
                        key={p}
                        style={{
                          padding: '12px 0',
                          borderBottom: '1px solid var(--border-hairline)',
                        }}
                      >
                        <div className="flex justify-between items-center mb-2">
                          <span style={{ color: PLANET_COLORS[p], fontWeight: 600, fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <PlanetGlyph planet={p} size={14} color={PLANET_COLORS[p]} />
                            <span>{formatPlanet(p)}</span>
                          </span>
                          <div className="flex gap-1">
                            {pos.isRetrograde && (
                              <span className="badge badge-violet" style={{ fontSize: '0.67rem' }}>
                                {isMr ? '℞ वक्री' : '℞ Retro'}
                              </span>
                            )}
                            {pos.isCombust && (
                              <span className="badge badge-crimson" style={{ fontSize: '0.67rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                <Flame size={10} />
                                <span>{isMr ? 'अस्त' : 'Combust'}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="grid-2" style={{ gap: '4px 12px', fontSize: '0.78rem' }}>
                          <div className="text-muted">{isMr ? 'रास:' : 'Sign:'} <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{formatSign(pos.sign)}</span></div>
                          <div className="text-muted">{isMr ? 'अंश:' : 'Degree:'} <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{pos.dmsString}</span></div>
                          <div className="text-muted">{isMr ? 'नक्षत्र:' : 'Nakshatra:'} <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{pos.nakshatra.name}</span></div>
                          <div className="text-muted">{isMr ? 'स्थिती:' : 'Dignity:'} <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{formatDignity(pos.dignity)}</span></div>
                        </div>

                        {analysis && (
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs text-muted">{isMr ? 'बळ:' : 'Strength:'}</span>
                            <div className="strength-bar" style={{ flex: 1, marginTop: 0, height: 3 }}>
                              <div
                                className="strength-fill"
                                style={{
                                  width: `${analysis.strengthScore}%`,
                                  background: analysis.strengthLevel === 'Strong' ? 'var(--semantic-supportive-fg)' : analysis.strengthLevel === 'Moderate' ? 'var(--accent-fill)' : 'var(--semantic-challenging-fg)',
                                }}
                              />
                            </div>
                            <span className="text-xs text-muted font-mono">{analysis.strengthScore}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
