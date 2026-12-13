import React, { useState } from 'react';
import type { KundaliChart, Planet, AspectRelation } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import { aspectsGivenBy, aspectsReceivedBy } from '../../core/aspects';
import { useLanguage } from '../../context/LanguageContext';
import { getTranslation } from '../../translations';
import { usePlanetColors } from '../../utils/planetColors';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';
import { Eye, Inbox, Flame, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';

interface Props { chart: KundaliChart }

const PLANETS: Planet[] = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];

const NATURAL_MALEFICS = new Set(['Saturn','Mars','Rahu','Ketu','Sun']);
const NATURAL_BENEFICS = new Set(['Jupiter','Venus','Mercury','Moon']);

// ─── Influence badge ──────────────────────────────────────────────────────────

function influenceOf(
  fromPlanet: Planet,
  chart: KundaliChart,
  lang: string = 'en'
): { label: string; color: string; bg: string; border: string; why: string } {
  const analysis = chart.planetAnalysis[fromPlanet];
  const isNatBenefic = NATURAL_BENEFICS.has(fromPlanet);
  const isNatMalefic = NATURAL_MALEFICS.has(fromPlanet);
  const fnRole = analysis?.functionalNature;
  const strength = analysis?.strengthLevel;

  const isMr = lang === 'mr';
  const pName = isMr
    ? (getTranslation('mr', `planet.${fromPlanet}`) || PLANET_LABELS[fromPlanet]?.sanskrit || fromPlanet)
    : PLANET_LABELS[fromPlanet].english;

  if (fnRole === 'Yogakaraka') return {
    label: isMr ? 'अनुकूल' : 'Supportive',
    color: 'var(--semantic-supportive-fg)',
    bg: 'var(--semantic-supportive-bg)',
    border: 'var(--semantic-supportive-border)',
    why: isMr
      ? `${pName} हा तुमच्या लग्नासाठी विशेष शुभ (योगकारक) ग्रह असल्याने त्याची दृष्टी पोषक व लाभदायक ठरते.`
      : `${pName} is a special activating planet (Yogakaraka) for your rising sign and is naturally supportive here.`,
  };
  if (isNatBenefic && fnRole === 'Benefic' && strength !== 'Weak') return {
    label: isMr ? 'अनुकूल' : 'Supportive',
    color: 'var(--semantic-supportive-fg)',
    bg: 'var(--semantic-supportive-bg)',
    border: 'var(--semantic-supportive-border)',
    why: isMr
      ? `${pName} हा नैसर्गिक शुभ ग्रह असून लग्नाला अनुकूल असल्याने त्याची दृष्टी रचनात्मक व शुभ मानली जाते.`
      : `${pName} is a natural benefic with a supportive role for your Lagna. Its influence tends to be constructive.`,
  };
  if (isNatBenefic && strength === 'Weak') return {
    label: isMr ? 'मिश्र' : 'Mixed',
    color: 'var(--semantic-neutral-fg)',
    bg: 'var(--semantic-neutral-bg)',
    border: 'var(--semantic-neutral-border)',
    why: isMr
      ? `${pName} हा नैसर्गिक शुभ ग्रह असला तरी कुंडलीत काहीसा कमजोर असल्याने दृष्टीचा प्रभाव मध्यम राहतो.`
      : `${pName} is naturally supportive but is somewhat weakened in this chart, making its influence inconsistent.`,
  };
  if (isNatMalefic && fnRole === 'Benefic' && strength === 'Strong') return {
    label: isMr ? 'मिश्र' : 'Mixed',
    color: 'var(--semantic-neutral-fg)',
    bg: 'var(--semantic-neutral-bg)',
    border: 'var(--semantic-neutral-border)',
    why: isMr
      ? `${pName} नैसर्गिक क्रूर ग्रह असला तरी लग्नासाठी शुभकारक असल्याने शिस्त व परिश्रमातून उत्तम फळ देतो.`
      : `${pName} is naturally a challenging planet, but its functional role here is positive. Results are mixed — discipline and pressure can ultimately be productive.`,
  };
  if (fnRole === 'Malefic' && analysis?.isAfflicted) return {
    label: isMr ? 'आव्हानात्मक' : 'Challenging',
    color: 'var(--semantic-challenging-fg)',
    bg: 'var(--semantic-challenging-bg)',
    border: 'var(--semantic-challenging-border)',
    why: isMr
      ? `${pName} लग्नासाठी आव्हानात्मक भूमिकेत असून अडचणीत असल्याने संबंधित भावावर ताण निर्माण करू शकतो.`
      : `${pName} plays a challenging functional role for your Lagna and is itself under difficult influences, amplifying its pressure on whatever it aspects.`,
  };
  if (isNatMalefic && fnRole === 'Malefic') return {
    label: isMr ? 'आव्हानात्मक' : 'Challenging',
    color: 'var(--semantic-challenging-fg)',
    bg: 'var(--semantic-challenging-bg)',
    border: 'var(--semantic-challenging-border)',
    why: isMr
      ? `${pName} या पत्रिकेत क्रूर भूमिकेत असल्याने संबंधित भावात विलंब, परीक्षा किंवा कठोर परिश्रम आणू शकतो.`
      : `${pName} is both a natural and functional malefic here. Its aspects tend to create pressure, delays, or tests in the areas it touches.`,
  };
  return {
    label: isMr ? 'मिश्र' : 'Mixed',
    color: 'var(--semantic-neutral-fg)',
    bg: 'var(--semantic-neutral-bg)',
    border: 'var(--semantic-neutral-border)',
    why: isMr
      ? `${pName} ग्रहाचा प्रभाव मिश्र स्वरूपाचा असून इतर ग्रह स्थितीवर अवलंबून राहील.`
      : `${pName}'s influence is mixed — it brings both constructive and challenging qualities depending on how the rest of the chart supports it.`,
  };
}

// ─── House summary line ───────────────────────────────────────────────────────

const HOUSE_THEMES_EN: Record<number, string> = {
  1:'Health & personality', 2:'Wealth & family speech',
  3:'Courage, siblings & short journeys', 4:'Home, mother & emotional security',
  5:'Creativity, children & intelligence', 6:'Health challenges, work & service',
  7:'Relationships & marriage', 8:'Transformation, longevity & hidden matters',
  9:'Luck, higher wisdom & father', 10:'Career & public reputation',
  11:'Income & social gains', 12:'Spiritual growth & foreign connections',
};

const HOUSE_THEMES_MR: Record<number, string> = {
  1:'आरोग्य व व्यक्तिमत्त्व', 2:'संपत्ती, कुटुंब व वाणी',
  3:'धैर्य, भावंडं व पराक्रम', 4:'घर, आई व मानसिक सुख',
  5:'बुद्धिमत्ता, संतती व शिक्षण', 6:'आरोग्य, नोकरी व सेवा',
  7:'विवाह, भागीदारी व नातेसंबंध', 8:'परिवर्तन, गूढ ज्ञान व आयुष्य',
  9:'भाग्य, धर्म व उच्च शिक्षण', 10:'करिअर, प्रतिष्ठा व कार्यक्षेत्र',
  11:'उत्पन्न, लाभ व मित्रपरिवार', 12:'अध्यात्म, खर्च व परदेश गमन',
};

// ─── Single aspect row (flat hairline-divided) ────────────────────────────────

function AspectRow({
  aspect, chart, direction,
}: { aspect: AspectRelation; chart: KundaliChart; direction: 'cast' | 'received' }) {
  const { language, t, formatPlanet, formatSign } = useLanguage();
  const PC = usePlanetColors();
  const [open, setOpen] = useState(false);

  const target = aspect.toHouse;
  const targetPlanet = aspect.toPlanet;
  const targetHouse  = chart.houses[target - 1];
  const targetSign   = targetHouse?.sign ?? '—';
  const inf = influenceOf(aspect.fromPlanet, chart, language);

  const offsetLabels: Record<number,string> = {
    7: language === 'mr' ? '७ वी (समोरासमोर)' : '7th (opposite)',
    4: language === 'mr' ? '४ थी' : '4th',
    8: language === 'mr' ? '८ वी' : '8th',
    5: language === 'mr' ? '५ वी' : '5th',
    9: language === 'mr' ? '९ वी' : '9th',
    3: language === 'mr' ? '३ री' : '3rd',
    10: language === 'mr' ? '१० वी' : '10th',
  };

  const fromLabel  = formatPlanet(aspect.fromPlanet);
  const fromHouse  = aspect.fromHouse;
  const fromSign   = chart.planets[aspect.fromPlanet]?.sign ?? '—';
  const houseTheme = language === 'mr' ? HOUSE_THEMES_MR[target] : HOUSE_THEMES_EN[target];

  return (
    <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-hairline)' }}>
      {/* Clean Inline Relationship Flow */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
        <div className="aspect-inline-flow">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: PC[aspect.fromPlanet] }}>
            <PlanetGlyph planet={aspect.fromPlanet} size={14} color={PC[aspect.fromPlanet]} />
            <span>{fromLabel}</span>
          </span>

          <ArrowRight size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />

          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-primary)' }}>
            <span className="font-mono">H{target}</span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500, fontSize: '0.82rem' }}>({formatSign(targetSign)})</span>
          </span>

          {targetPlanet && (
            <>
              <ArrowRight size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: PC[targetPlanet] }}>
                <PlanetGlyph planet={targetPlanet} size={14} color={PC[targetPlanet]} />
                <span>{formatPlanet(targetPlanet)}</span>
              </span>
            </>
          )}
        </div>

        <span
          className="badge"
          style={{ background: inf.bg, color: inf.color, border: `1px solid ${inf.border}`, flexShrink: 0 }}
        >
          {inf.label}
        </span>
      </div>

      {/* House Theme */}
      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
        <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
          {language === 'mr' ? 'प्रभावित क्षेत्र: ' : 'Governs: '}
        </strong>
        {houseTheme ?? `house ${target} themes`}
      </div>

      {/* Explanation */}
      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
        {targetPlanet && direction === 'cast'
          ? (language === 'mr'
              ? `${fromLabel} ग्रह या दृष्टीद्वारे ${formatPlanet(targetPlanet)} ग्रहावर थेट प्रभाव टाकतो. `
              : `${fromLabel} directly influences ${formatPlanet(targetPlanet)} through this aspect. `)
          : ''}
        {inf.why}
      </p>

      {/* Quiet technical disclosure */}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className="quiet-link-btn"
        style={{ marginTop: '8px', padding: '2px 0', fontSize: '0.74rem' }}
      >
        {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        <span>{open ? t('common.hideTechnical') : t('common.technicalDetails')}</span>
      </button>

      {open && (
        <div className="editorial-callout fade-in" style={{ marginTop: '8px', fontSize: '0.78rem' }}>
          <div className="info-row"><span className="label">{language === 'mr' ? 'दृष्टी नियम' : 'Aspect rule'}</span><span className="value">{aspect.rule}</span></div>
          <div className="info-row"><span className="label">{language === 'mr' ? 'दृष्टी टाकणारा ग्रह' : 'From planet'}</span><span className="value">{fromLabel} ({formatSign(fromSign)}, {language === 'mr' ? 'भाव' : 'H'}{fromHouse})</span></div>
          <div className="info-row"><span className="label">{language === 'mr' ? 'दृष्टी अंतर' : 'House offset'}</span><span className="value font-mono">{offsetLabels[aspect.houseOffset] ?? aspect.houseOffset + 'th'}</span></div>
          <div className="info-row"><span className="label">{t('common.strength')}</span><span className="value">{aspect.strength}</span></div>
          <div className="info-row"><span className="label">{language === 'mr' ? 'कार्यात्मक स्वभाव' : 'Functional role'}</span><span className="value">{chart.planetAnalysis[aspect.fromPlanet]?.functionalNature ?? '—'}</span></div>
        </div>
      )}
    </div>
  );
}

// ─── Main Explorer ────────────────────────────────────────────────────────────

export default function DrishtiExplorer({ chart }: Props) {
  const { language, formatPlanet, formatSign } = useLanguage();
  const PC = usePlanetColors();
  const [selected, setSelected] = useState<Planet>('Sun');
  const [view, setView]         = useState<'cast'|'received'>('cast');

  const { aspects, planets } = chart;
  const pos = planets[selected];

  const given    = aspectsGivenBy(selected, aspects);
  const received = aspectsReceivedBy(selected, aspects);
  const displayed = view === 'cast' ? given : received;
  const isMr = language === 'mr';

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Consolidated Header + Direction Switcher + Flush 9-Planet Matrix */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '16px 20px',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              {isMr ? 'ग्रह दृष्टी विश्लेषण (Drishti)' : 'Drishti Explorer'}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '3px 0 0' }}>
              {isMr ? 'कोणत्याही ग्रहाने दिलेली व त्याच्यावर पडलेली शास्त्रीय पराशरी दृष्टी.' : 'Classical Parashari planetary aspects cast and received.'}
            </p>
          </div>

          <div className="segmented-control" role="group" aria-label="Drishti direction">
            <button
              type="button"
              className={`segmented-btn ${view === 'cast' ? 'active' : ''}`}
              aria-pressed={view === 'cast'}
              onClick={() => setView('cast')}
            >
              <Eye size={13} strokeWidth={1.75} />
              <span>{isMr ? 'दिलेली दृष्टी' : 'Cast'}</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${view === 'received' ? 'active' : ''}`}
              aria-pressed={view === 'received'}
              onClick={() => setView('received')}
            >
              <Inbox size={13} strokeWidth={1.75} />
              <span>{isMr ? 'पडलेली दृष्टी' : 'Received'}</span>
            </button>
          </div>
        </div>

        {/* Flush 9-Planet Matrix */}
        <div className="planet-guide-strip planet-guide-strip--flush" role="tablist" aria-label="Select planet">
          {PLANETS.map(p => {
            const pPos = planets[p];
            const isSelected = p === selected;
            return (
              <button
                type="button"
                key={p}
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelected(p)}
                className={`planet-guide-cell ${isSelected ? 'is-selected' : ''}`}
              >
                <PlanetGlyph planet={p} size={14} color={isSelected ? PC[p] : 'var(--text-muted)'} />
                <span style={{ fontSize: '0.72rem', fontWeight: isSelected ? 700 : 600, color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                  {formatPlanet(p)}
                </span>
                <span className="font-mono" style={{ fontSize: '0.64rem', color: 'var(--text-muted)' }}>
                  {isMr ? `भा${pPos.house}` : `H${pPos.house}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Integrated Selected Planet Context Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px 16px',
            padding: '12px 20px',
            borderTop: '1px solid var(--border-hairline)',
            background: 'var(--surface-overlay)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <PlanetGlyph planet={selected} size={18} color={PC[selected]} />
            <span style={{ fontWeight: 700, fontSize: '0.94rem', color: PC[selected] }}>
              {formatPlanet(selected)}
            </span>
            <span className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              {isMr
                ? `भाव ${pos.house} (${formatSign(pos.sign)}) · ${pos.nakshatra.name} चरण ${pos.nakshatraPosition.pada}`
                : `H${pos.house} (${pos.sign}) · ${pos.nakshatra.name} P${pos.nakshatraPosition.pada}`}
            </span>
            {pos.isRetrograde && <span className="badge badge-violet" style={{ fontSize: '0.68rem' }}>℞ {isMr ? 'वक्री' : 'Retro'}</span>}
            {pos.isCombust && <span className="badge badge-crimson inline-flex items-center gap-1" style={{ fontSize: '0.68rem' }}><Flame size={10} /> {isMr ? 'अस्त' : 'Combust'}</span>}
          </div>

          <div className="font-mono" style={{ display: 'flex', gap: '14px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            <span>
              {isMr ? 'दिली: ' : 'Casts '}
              <strong style={{ color: 'var(--text-primary)' }}>{given.length}</strong>
            </span>
            <span>
              {isMr ? 'मिळाली: ' : 'Receives '}
              <strong style={{ color: 'var(--text-primary)' }}>{received.length}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Unified Flat Hairline Results List */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-hairline)',
          }}
        >
          <span className="card-title">
            {view === 'cast'
              ? <><Eye size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} /> <span>{isMr ? `${formatPlanet(selected)} ची दृष्टी` : `Aspects cast by ${formatPlanet(selected)}`}</span></>
              : <><Inbox size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} /> <span>{isMr ? `${formatPlanet(selected)} वर पडलेली दृष्टी` : `Aspects received by ${formatPlanet(selected)}`}</span></>
            }
          </span>
          <span className="font-mono text-xs text-muted">{displayed.length}</span>
        </div>

        {displayed.length === 0 ? (
          <div style={{ padding: '28px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
            {view === 'cast'
              ? (isMr
                  ? `${formatPlanet(selected)} ची कोणतीही विशेष दृष्टी नाही.`
                  : `${formatPlanet(selected)} casts no tracked aspects in this configuration.`)
              : (isMr
                  ? `या पत्रिकेत कोणत्याही ग्रहाची दृष्टी ${formatPlanet(selected)} वर पडत नाही.`
                  : `No planets are aspecting ${formatPlanet(selected)} in this chart.`)
            }
          </div>
        ) : (
          <div>
            {displayed.map((asp, i) => (
              <AspectRow key={i} aspect={asp} chart={chart} direction={view} />
            ))}
          </div>
        )}
      </div>

      {/* Collapsible Full Drishti Matrix */}
      <details>
        <summary style={{ cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', padding: '4px 0' }}>
          {isMr ? 'संपूर्ण दृष्टी तक्ता (Full Drishti Matrix)' : 'Full Graha Drishti Matrix'}
        </summary>
        <MatrixView chart={chart} />
      </details>
    </div>
  );
}

// ─── Full Matrix (flush full-bleed table) ─────────────────────────────────────

function MatrixView({ chart }: { chart: KundaliChart }) {
  const { language, formatPlanet } = useLanguage();
  const PC = usePlanetColors();
  const { aspects, planets } = chart;
  const aspectMap: Record<string, Record<number, { strength: string; rule: string }>> = {};
  for (const a of aspects) {
    if (!aspectMap[a.fromPlanet]) aspectMap[a.fromPlanet] = {};
    aspectMap[a.fromPlanet][a.toHouse] = { strength: a.strength, rule: a.rule };
  }

  return (
    <div className="card" style={{ marginTop: '10px', padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border-hairline)', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
        {language === 'mr'
          ? 'ग्रह दृष्टी तक्ता — ओळ: दृष्टी टाकणारा ग्रह, स्तंभ: प्रभावित भाव'
          : 'Graha Drishti Matrix — Row casts, Column receives'}
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table className="data-table" style={{ fontSize: '0.74rem' }}>
          <thead>
            <tr>
              <th className="sticky-col-1">{language === 'mr' ? 'ग्रह' : 'Planet'}</th>
              {Array.from({ length:12 }, (_,i) => (
                <th key={i} className="font-mono" style={{ textAlign:'center', padding:'8px 6px' }}>
                  {language === 'mr' ? `भा${i+1}` : `H${i+1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PLANETS.map(p => (
              <tr key={p}>
                <td className="sticky-col-1" style={{ color: PC[p], fontWeight: 700, whiteSpace: 'nowrap' }}>
                  {PLANET_LABELS[p].symbol} {formatPlanet(p).substring(0, 4)}
                </td>
                {Array.from({ length:12 }, (_,i) => {
                  const h = i + 1;
                  const isOwn = planets[p].house === h;
                  const asp = aspectMap[p]?.[h];
                  return (
                    <td key={h} style={{ textAlign:'center', padding:'6px' }}>
                      {isOwn ? <span style={{ color: PC[p], fontWeight: 700 }}>●</span>
                      : asp   ? <span className={`aspect-cell ${asp.strength === 'Full' ? 'aspect-full' : 'aspect-partial'}`} style={{ margin: '0 auto' }}>●</span>
                      : <span style={{ color: 'var(--border-strong)' }}>·</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
