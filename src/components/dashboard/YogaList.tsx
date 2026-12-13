import React, { useState } from 'react';
import type { KundaliChart, YogaResult } from '../../core/models';
import { useLanguage } from '../../context/LanguageContext';
import {
  Award,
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
  Exceptional: 'var(--accent-fg)',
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
  const isMr = language === 'mr';

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* ─── Consolidated Summary Header + Flush 4-Col KPI Strip ──────────── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px 16px',
            padding: '16px 20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Award size={16} strokeWidth={1.75} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              {isMr ? 'कुंडलीतील राजयोग व शुभ योग' : 'Raj Yogas in this Kundali'}
            </h2>
          </div>
          <span className="font-mono text-xs text-muted">
            {yogas.length} {isMr ? 'योग उपस्थित' : 'detected'}
          </span>
        </div>

        <div className="kpi-strip kpi-strip--flush">
          <div className="kpi-cell">
            <div className="kpi-label">{isMr ? 'एकूण योग' : 'Detected Yogas'}</div>
            <div className="kpi-value font-mono" style={{ color: 'var(--accent-fg)' }}>{yogas.length}</div>
          </div>

          <div className="kpi-cell">
            <div className="kpi-label">{isMr ? 'अतिउत्कृष्ट व बलवान' : 'Strong & Exceptional'}</div>
            <div className="kpi-value font-mono" style={{ color: 'var(--semantic-supportive-fg)' }}>{strongYogas.length}</div>
          </div>

          <div className="kpi-cell">
            <div className="kpi-label">{isMr ? 'मध्यम प्रभाव' : 'Moderate'}</div>
            <div className="kpi-value font-mono" style={{ color: 'var(--semantic-neutral-fg)' }}>{moderateYogas.length}</div>
          </div>

          <div className="kpi-cell">
            <div className="kpi-label">{isMr ? 'आव्हानात्मक योग' : 'Challenging'}</div>
            <div className="kpi-value font-mono" style={{ color: 'var(--semantic-challenging-fg)' }}>{challenging.length}</div>
          </div>
        </div>
      </div>

      {/* ─── Category Filter Bar ──────────────────────────────────────────── */}
      {categories.length > 1 && (
        <div>
          <div className="segmented-control" style={{ flexWrap: 'wrap' }} role="group" aria-label={isMr ? 'योग प्रकार गाळणी' : 'Filter yogas by category'}>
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
                  <span>{cat === 'All' ? (isMr ? 'सर्व योग' : 'All Yogas') : getCategoryLabel(cat, language)}</span>
                  <span className="font-mono" style={{ fontSize: '0.7rem', opacity: 0.7 }}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Yoga List / Grid ─────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '36px 20px' }}>
          <Award size={22} strokeWidth={1.5} style={{ color: 'var(--text-muted)', margin: '0 auto 10px' }} />
          <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--text-primary)' }}>
            {isMr ? 'योग आढळले नाहीत' : 'No Matching Yogas'}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {isMr ? 'या वर्गामध्ये कोणताही योग आढळला नाही.' : 'No yogas found in this category for the current chart.'}
          </p>
        </div>
      ) : (
        <div className="grid-desktop-2" style={{ alignItems: 'start', gap: '16px' }}>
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
  const isMr = language === 'mr';

  return (
    <div className="accordion-card">
      <button
        type="button"
        className="accordion-trigger"
        aria-expanded={isExpanded}
        onClick={onToggle}
        style={{ alignItems: 'flex-start', padding: '15px 18px' }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isChallenge
              ? <AlertTriangle size={14} strokeWidth={1.75} style={{ color: 'var(--semantic-challenging-fg)', flexShrink: 0 }} />
              : <Award size={14} strokeWidth={1.75} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            }
            <span style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)', lineHeight: 1.35 }}>
              {isMr ? (yoga.nameMr || yoga.sanskritName || yoga.name) : yoga.name}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
            <span className={`badge ${badgeClass}`} style={{ fontSize: '0.67rem' }}>
              {getCategoryLabel(yoga.category, language)}
            </span>
            <span style={{ fontSize: '0.74rem', fontWeight: 600, color: STRENGTH_COLORS[yoga.strength] || 'var(--text-muted)' }}>
              · {getStrengthLabel(yoga.strength, language)}
            </span>
          </div>

          <p className="editorial-text" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '8px', marginBottom: 0, lineHeight: 1.58 }}>
            {isMr ? (yoga.descriptionMr || yoga.description) : yoga.description}
          </p>
        </div>

        <span style={{
          color: 'var(--text-muted)',
          transition: 'transform 0.2s ease',
          transform: isExpanded ? 'rotate(180deg)' : 'none',
          padding: '2px',
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
        }}>
          <ChevronDown size={15} />
        </span>
      </button>

      {isExpanded && (
        <div className="fade-in" style={{ borderTop: '1px solid var(--border-hairline)' }}>
          {/* Flush 3-Column Factors Strip */}
          <div className="kpi-strip kpi-strip--3 kpi-strip--flush" style={{ borderTop: 'none', borderBottom: '1px solid var(--border-hairline)' }}>
            <div className="kpi-cell" style={{ padding: '10px 14px' }}>
              <div className="kpi-label">{isMr ? 'ग्रह' : 'Planets'}</div>
              <div className="kpi-value" style={{ fontSize: '0.82rem' }}>
                {yoga.planetsInvolved.map(p => formatPlanet(p)).join(', ')}
              </div>
            </div>
            <div className="kpi-cell" style={{ padding: '10px 14px' }}>
              <div className="kpi-label">{isMr ? 'भाव' : 'Houses'}</div>
              <div className="kpi-value font-mono" style={{ fontSize: '0.82rem' }}>
                {yoga.housesInvolved.map(h => (isMr ? `भा${h}` : `H${h}`)).join(', ')}
              </div>
            </div>
            <div className="kpi-cell" style={{ padding: '10px 14px' }}>
              <div className="kpi-label">{isMr ? 'राशी' : 'Signs'}</div>
              <div className="kpi-value" style={{ fontSize: '0.82rem' }}>
                {yoga.signsInvolved.map(s => formatSign(s)).join(', ')}
              </div>
            </div>
          </div>

          <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {yoga.positiveEffects && (
              <div className="editorial-callout editorial-callout--supportive">
                <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--semantic-supportive-fg)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <CheckCircle2 size={12} strokeWidth={1.75} />
                  <span>{isMr ? 'शुभ फळ व प्रभाव' : 'Positive Influence'}</span>
                </div>
                <p className="editorial-text" style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
                  {isMr ? (yoga.positiveEffectsMr || yoga.positiveEffects) : yoga.positiveEffects}
                </p>
              </div>
            )}

            {yoga.cautionaryEffects && (
              <div className="editorial-callout">
                <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--semantic-neutral-fg)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <AlertTriangle size={12} strokeWidth={1.75} />
                  <span>{isMr ? 'सजगता व मर्यादा' : 'Cautionary Guidance'}</span>
                </div>
                <p className="editorial-text" style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
                  {isMr ? (yoga.cautionaryEffectsMr || yoga.cautionaryEffects) : yoga.cautionaryEffects}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
