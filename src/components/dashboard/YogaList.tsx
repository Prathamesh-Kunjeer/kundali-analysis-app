import React, { useState } from 'react';
import type { KundaliChart, YogaResult } from '../../core/models';
import { useLanguage } from '../../context/LanguageContext';
import {
  Award,
  Scale,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react';

interface Props { chart: KundaliChart; }

const CATEGORY_BADGE_CLASS: Record<string, string> = {
  Mahapurusha: 'badge-gold',
  RajaYoga: 'badge-gold',
  DhanaYoga: 'badge-supportive',
  AuspiciousYoga: 'badge-supportive',
  InauspiciousYoga: 'badge-challenging',
  VipareetsRajaYoga: 'badge-neutral',
};

const STRENGTH_COLORS: Record<string, string> = {
  Exceptional: 'var(--brand-400)',
  Strong: 'var(--semantic-supportive-fg)',
  Moderate: 'var(--semantic-neutral-fg)',
  Mild: 'var(--text-muted)',
};

function getCategoryLabel(cat: string, lang: string = 'en'): string {
  if (lang === 'mr') {
    const mrMap: Record<string, string> = {
      Mahapurusha: 'पंच महापुरुष योग',
      RajaYoga: 'राजयोग',
      DhanaYoga: 'धनयोग',
      AuspiciousYoga: 'शुभ योग',
      InauspiciousYoga: 'आव्हानात्मक योग',
      VipareetsRajaYoga: 'विपरीत राजयोग',
    };
    return mrMap[cat] || cat;
  }
  const enMap: Record<string, string> = {
    Mahapurusha: 'Pancha Mahapurusha',
    RajaYoga: 'Raja Yoga',
    DhanaYoga: 'Dhana Yoga',
    AuspiciousYoga: 'Auspicious Yoga',
    InauspiciousYoga: 'Challenging Yoga',
    VipareetsRajaYoga: 'Vipareeta Raja Yoga',
  };
  return enMap[cat] || cat;
}

function getStrengthLabel(str: string, lang: string = 'en'): string {
  if (lang === 'mr') {
    const mrMap: Record<string, string> = {
      Exceptional: 'अतिउत्कृष्ट',
      Strong: 'बलवान',
      Moderate: 'मध्यम',
      Mild: 'सौम्य',
    };
    return mrMap[str] || str;
  }
  return str;
}

export default function YogaList({ chart }: Props) {
  const { language } = useLanguage();
  const [filter, setFilter] = useState<string>('All');
  const [expanded, setExpanded] = useState<string | null>(null);

  const { yogas } = chart;
  const categories = ['All', ...Array.from(new Set(yogas.map(y => y.category)))];

  const filtered = filter === 'All' ? yogas : yogas.filter(y => y.category === filter);
  const challenging = yogas.filter(y => y.category === 'InauspiciousYoga');
  const strongYogas = yogas.filter(y => ['Exceptional', 'Strong'].includes(y.strength));
  const moderateYogas = yogas.filter(y => y.strength === 'Moderate');

  return (
    <div className="fade-in">
      {/* ─── Hero Summary Header ───────────────────────────────────────── */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Award size={19} color="var(--brand-400)" />
              <span>{language === 'mr' ? 'कुंडलीतील राजयोग व शुभ योग' : 'Raj Yogas in this Kundali'}</span>
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.25rem', marginBottom: 0 }}>
              {language === 'mr'
                ? 'शुभ ग्रह स्थाने व परस्पर संबंधातून निर्माण झालेले विशेष प्रभाव आणि संधी.'
                : 'Special planetary alliances indicating personal potentials, career heights, and supportive karmic combinations.'}
            </p>
          </div>
          <span className="badge badge-gold font-mono" style={{ fontSize: '0.76rem' }}>
            {yogas.length} {language === 'mr' ? 'योग उपस्थित' : 'Total Detected'}
          </span>
        </div>

        {/* Metric Strip */}
        <div className="kpi-strip">
          <div className="kpi-cell">
            <div className="kpi-label">
              {language === 'mr' ? 'एकूण उपस्थित योग' : 'Detected Yogas'}
            </div>
            <div className="kpi-value font-mono" style={{ color: 'var(--brand-400)' }}>
              {yogas.length}
            </div>
          </div>

          <div className="kpi-cell">
            <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <CheckCircle2 size={12} color="var(--semantic-supportive-fg)" />
              <span>{language === 'mr' ? 'अतिउत्कृष्ट व बलवान' : 'Strong & Exceptional'}</span>
            </div>
            <div className="kpi-value font-mono" style={{ color: 'var(--semantic-supportive-fg)' }}>
              {strongYogas.length}
            </div>
          </div>

          <div className="kpi-cell">
            <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Scale size={12} color="var(--semantic-neutral-fg)" />
              <span>{language === 'mr' ? 'मध्यम प्रभाव' : 'Moderate Strength'}</span>
            </div>
            <div className="kpi-value font-mono" style={{ color: 'var(--semantic-neutral-fg)' }}>
              {moderateYogas.length}
            </div>
          </div>

          <div className="kpi-cell">
            <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <AlertTriangle size={12} color="var(--semantic-challenging-fg)" />
              <span>{language === 'mr' ? 'आव्हानात्मक योग' : 'Challenging Yogas'}</span>
            </div>
            <div className="kpi-value font-mono" style={{ color: 'var(--semantic-challenging-fg)' }}>
              {challenging.length}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Category Filter Bar ─────────────────────────────────────── */}
      <div style={{ marginBottom: '1.25rem' }}>
        <div className="segmented-control" style={{ flexWrap: 'wrap' }} role="group" aria-label={language === 'mr' ? 'योग प्रकार गाळणी' : 'Filter yogas by category'}>
          {categories.map(cat => {
            const count = cat === 'All' ? yogas.length : yogas.filter(y => y.category === cat).length;
            const isAct = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isAct}
                className={`segmented-btn ${isAct ? 'active' : ''}`}
                onClick={() => setFilter(cat)}
              >
                <span>{cat === 'All' ? (language === 'mr' ? 'सर्व योग' : 'All Yogas') : getCategoryLabel(cat, language)}</span>
                <span className="font-mono" style={{ fontSize: '0.7rem', opacity: 0.75 }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Yoga Cards Grid (Desktop 2-Column) ─────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="empty-state-card fade-in">
          <div className="empty-icon-tile">
            <Award size={22} strokeWidth={1.5} />
          </div>
          <h3>{language === 'mr' ? 'योग आढळले नाहीत' : 'No Matching Yogas'}</h3>
          <p>
            {language === 'mr'
              ? 'या वर्गामध्ये कोणताही योग आढळला नाही.'
              : 'No yogas found in this category for the current chart.'}
          </p>
        </div>
      ) : (
        <div className="grid-desktop-2" style={{ alignItems: 'start' }}>
          {filtered.map(yoga => (
            <YogaCard
              key={yoga.id}
              yoga={yoga}
              isExpanded={expanded === yoga.id}
              onToggle={() => setExpanded(expanded === yoga.id ? null : yoga.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function YogaCard({ yoga, isExpanded, onToggle }: {
  yoga: YogaResult;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const { language, formatPlanet, formatSign } = useLanguage();
  const isChallenge = yoga.category === 'InauspiciousYoga';
  const badgeClass = CATEGORY_BADGE_CLASS[yoga.category] || 'badge-subtle';

  return (
    <div className="accordion-card">
      <button
        type="button"
        className="accordion-trigger"
        aria-expanded={isExpanded}
        onClick={onToggle}
        style={{ alignItems: 'flex-start' }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flex: 1, minWidth: 0 }}>
          <div style={{
            width: 34,
            height: 34,
            borderRadius: 'var(--radius-sm)',
            background: isChallenge ? 'var(--semantic-challenging-bg)' : 'var(--surface-overlay)',
            border: `1px solid ${isChallenge ? 'var(--semantic-challenging-border)' : 'var(--border-subtle)'}`,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            color: isChallenge ? 'var(--semantic-challenging-fg)' : 'var(--brand-400)',
            marginTop: '0.1rem',
          }}>
            {isChallenge ? <AlertTriangle size={15} /> : <Award size={15} />}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)', lineHeight: 1.35 }}>
              {language === 'mr' ? (yoga.nameMr || yoga.sanskritName || yoga.name) : yoga.name}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
              <span className={`badge ${badgeClass}`} style={{ fontSize: '0.68rem' }}>
                {getCategoryLabel(yoga.category, language)}
              </span>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: STRENGTH_COLORS[yoga.strength] || 'var(--text-muted)' }}>
                · {getStrengthLabel(yoga.strength, language)}
              </span>
            </div>
            <p className="editorial-text" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.6rem', marginBottom: 0, lineHeight: 1.6 }}>
              {language === 'mr' ? (yoga.descriptionMr || yoga.description) : yoga.description}
            </p>
          </div>
        </div>

        <span style={{
          color: 'var(--text-muted)',
          transition: 'transform 0.2s ease',
          transform: isExpanded ? 'rotate(180deg)' : 'none',
          padding: '0.2rem',
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
          marginTop: '0.15rem',
        }}>
          <ChevronDown size={15} />
        </span>
      </button>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="accordion-body fade-in">
          {/* Planets, Houses, Signs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.5rem', marginBottom: '0.85rem' }}>
            <div style={{ background: 'var(--surface-overlay)', padding: '0.55rem 0.7rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {language === 'mr' ? 'संबंधित ग्रह' : 'Planets Involved'}
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.8rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                {yoga.planetsInvolved.map(p => formatPlanet(p)).join(', ')}
              </div>
            </div>

            <div style={{ background: 'var(--surface-overlay)', padding: '0.55rem 0.7rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {language === 'mr' ? 'संबंधित भाव' : 'Houses Involved'}
              </div>
              <div className="font-mono" style={{ fontWeight: 600, fontSize: '0.8rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                {yoga.housesInvolved.map(h => (language === 'mr' ? `भाव ${h}` : `H${h}`)).join(', ')}
              </div>
            </div>

            <div style={{ background: 'var(--surface-overlay)', padding: '0.55rem 0.7rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {language === 'mr' ? 'संबंधित राशी' : 'Signs Involved'}
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.8rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                {yoga.signsInvolved.map(s => formatSign(s)).join(', ')}
              </div>
            </div>
          </div>

          {/* Positive influence */}
          {yoga.positiveEffects && (
            <div style={{ marginBottom: yoga.cautionaryEffects ? '0.75rem' : 0 }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--semantic-supportive-fg)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={13} />
                <span>{language === 'mr' ? 'शुभ फळ व प्रभाव' : 'Positive Influence'}</span>
              </div>
              <div className="editorial-text" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {language === 'mr' ? (yoga.positiveEffectsMr || yoga.positiveEffects) : yoga.positiveEffects}
              </div>
            </div>
          )}

          {/* Cautionary Guidance */}
          {yoga.cautionaryEffects && (
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--semantic-neutral-fg)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <AlertTriangle size={13} />
                <span>{language === 'mr' ? 'सजगता व मर्यादा' : 'Cautionary Guidance'}</span>
              </div>
              <div className="editorial-text" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {language === 'mr' ? (yoga.cautionaryEffectsMr || yoga.cautionaryEffects) : yoga.cautionaryEffects}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
