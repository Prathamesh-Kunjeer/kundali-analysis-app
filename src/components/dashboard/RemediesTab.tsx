import React, { useState, useMemo } from 'react';
import type { KundaliChart, Planet, PlanetAnalysis } from '../../core/models';
import { PLANET_LABELS } from '../../core/constants';
import { useLanguage } from '../../context/LanguageContext';
import {
  PLANET_REMEDIES,
  classifyRemedyStatus,
  getWhyExplanation,
  type RemedyItem,
  type ClassicalPlanet,
} from '../../core/planetRemedies';
import { usePlanetColors } from '../../utils/planetColors';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';
import {
  Leaf,
  AlertTriangle,
  Scale,
  CheckCircle2,
  ChevronUp,
  ChevronDown,
  Clock,
  Flame,
  HeartHandshake,
  Gift,
  ShieldCheck,
} from 'lucide-react';

interface Props {
  chart: KundaliChart;
}

export default function RemediesTab({ chart }: Props) {
  const { language, t, formatPlanet } = useLanguage();
  const PC = usePlanetColors();
  const isMr = language === 'mr';

  const { attentionPlanets, supportPlanets, topPriorityPlanet } = useMemo(() => {
    const attention: { planet: ClassicalPlanet; analysis: PlanetAnalysis }[] = [];
    const support: { planet: ClassicalPlanet; analysis: PlanetAnalysis }[] = [];

    const planetKeys = Object.keys(chart.planetAnalysis) as Planet[];
    for (const p of planetKeys) {
      if (p === 'Ascendant') continue;
      const analysis = chart.planetAnalysis[p];
      if (!analysis) continue;

      const category = classifyRemedyStatus(analysis);
      if (category === 'attention') {
        attention.push({ planet: p as ClassicalPlanet, analysis });
      } else if (category === 'support') {
        support.push({ planet: p as ClassicalPlanet, analysis });
      }
    }

    attention.sort((a, b) => a.analysis.strengthScore - b.analysis.strengthScore);
    support.sort((a, b) => a.analysis.strengthScore - b.analysis.strengthScore);

    const topPriority = attention.length > 0 ? attention[0].planet : (support.length > 0 ? support[0].planet : null);

    return {
      attentionPlanets: attention,
      supportPlanets: support,
      topPriorityPlanet: topPriority,
    };
  }, [chart]);

  const totalFlagged = attentionPlanets.length + supportPlanets.length;

  return (
    <div className="fade-in" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '20px' }}>
      {/* ─── Consolidated Header + Flush 3-Column Summary Strip ───────────── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Leaf size={16} strokeWidth={1.75} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              {t('remedies.title')}
            </h2>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)', maxWidth: 720, lineHeight: 1.55 }}>
            {t('remedies.subtitle')}
          </p>
        </div>

        <div className="kpi-strip kpi-strip--3 kpi-strip--flush">
          <div className="kpi-cell">
            <div className="kpi-label">{t('remedies.needsAttention')}</div>
            <div className="kpi-value font-mono" style={{ color: attentionPlanets.length > 0 ? 'var(--semantic-challenging-fg)' : 'var(--text-muted)' }}>
              {attentionPlanets.length}
            </div>
          </div>
          <div className="kpi-cell">
            <div className="kpi-label">{t('remedies.needsSupport')}</div>
            <div className="kpi-value font-mono" style={{ color: 'var(--semantic-neutral-fg)' }}>
              {supportPlanets.length}
            </div>
          </div>
          <div className="kpi-cell">
            <div className="kpi-label">{t('remedies.highPriority')}</div>
            <div className="kpi-value" style={{ fontSize: '0.94rem', color: topPriorityPlanet ? (PC[topPriorityPlanet] || 'var(--accent-fg)') : 'var(--semantic-supportive-fg)' }}>
              {topPriorityPlanet ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <PlanetGlyph planet={topPriorityPlanet} size={14} color={PC[topPriorityPlanet] || 'var(--accent-fg)'} />
                  <span>{formatPlanet(topPriorityPlanet)}</span>
                </span>
              ) : (isMr ? 'सर्व संतुलित' : 'All Balanced')}
            </div>
          </div>
        </div>
      </div>

      {/* ─── All Balanced Edge-Case State ─────────────────────────────────── */}
      {totalFlagged === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '36px 20px' }}>
          <CheckCircle2 size={24} strokeWidth={1.75} style={{ color: 'var(--semantic-supportive-fg)', margin: '0 auto 10px' }} />
          <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            {t('remedies.allWell')}
          </h3>
        </div>
      )}

      {/* ─── Section 1: Planets Needing Attention ─────────────────────────── */}
      {attentionPlanets.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '0 2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertTriangle size={15} strokeWidth={1.75} color="var(--semantic-challenging-fg)" />
              <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                {t('remedies.needsAttention')}
              </h3>
            </div>
            <span className="font-mono text-xs" style={{ color: 'var(--semantic-challenging-fg)', fontWeight: 600 }}>
              {attentionPlanets.length}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {attentionPlanets.map(({ planet, analysis }) => (
              <RemedyCard
                key={planet}
                planet={planet}
                analysis={analysis}
                statusType="attention"
                isTopPriority={planet === topPriorityPlanet}
              />
            ))}
          </div>
        </section>
      )}

      {/* ─── Section 2: Planets Needing Support ───────────────────────────── */}
      {supportPlanets.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '0 2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Scale size={15} strokeWidth={1.75} color="var(--semantic-neutral-fg)" />
              <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                {t('remedies.needsSupport')}
              </h3>
            </div>
            <span className="font-mono text-xs" style={{ color: 'var(--semantic-neutral-fg)', fontWeight: 600 }}>
              {supportPlanets.length}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {supportPlanets.map(({ planet, analysis }) => (
              <RemedyCard
                key={planet}
                planet={planet}
                analysis={analysis}
                statusType="support"
                isTopPriority={planet === topPriorityPlanet}
              />
            ))}
          </div>
        </section>
      )}

      {/* ─── Quiet Cultural Footnote ──────────────────────────────────────── */}
      <p style={{ margin: '4px auto 0', maxWidth: 760, textAlign: 'center', fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.58, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <ShieldCheck size={13} strokeWidth={1.75} style={{ flexShrink: 0 }} />
        <span>
          <strong style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{isMr ? 'सूचना: ' : 'Note: '}</strong>
          {t('remedies.disclaimer')}
        </span>
      </p>
    </div>
  );
}

// ─── Sub-Component: Single Planet Remedy Card ─────────────────────────────────

interface RemedyCardProps {
  planet: ClassicalPlanet;
  analysis: PlanetAnalysis;
  statusType: 'attention' | 'support';
  isTopPriority: boolean;
}

function RemedyCard({ planet, analysis, statusType, isTopPriority }: RemedyCardProps) {
  const { language, t, formatPlanet, formatSign, formatDignity } = useLanguage();
  const PC = usePlanetColors();
  const [showTech, setShowTech] = useState(false);

  const guide = PLANET_REMEDIES[planet];
  const meta = PLANET_LABELS[planet];
  const pos = analysis.position;
  const whyText = getWhyExplanation(analysis, language);

  const isMr = language === 'mr';
  const planetColor = PC[planet] || 'var(--accent-fg)';

  const statusLabel =
    statusType === 'attention'
      ? t('remedies.needsAttention')
      : t('remedies.needsSupport');

  const statusBadgeClass =
    statusType === 'attention' ? 'badge-challenging' : 'badge-neutral';

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      {/* 1. Header + Editorial Why Callout */}
      <div style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '12px',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <PlanetGlyph planet={planet} size={18} color={planetColor} />
              <span style={{ fontWeight: 700, fontSize: '1.02rem', color: 'var(--text-primary)' }}>
                {formatPlanet(planet)}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                ({meta?.english} / {meta?.sanskrit})
              </span>
              {isTopPriority && (
                <span className="badge badge-gold" style={{ fontSize: '0.67rem' }}>
                  {t('remedies.highPriority')}
                </span>
              )}
            </div>
            <div className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              {isMr
                ? `भाव ${pos.house} (${formatSign(pos.sign)}) · ${guide?.traditionalFocus.mr}`
                : `H${pos.house} (${pos.sign}) · ${guide?.traditionalFocus.en}`}
            </div>
          </div>

          <span className={`badge ${statusBadgeClass}`} style={{ fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            {statusType === 'attention' ? <AlertTriangle size={11} strokeWidth={1.75} /> : <Scale size={11} strokeWidth={1.75} />}
            <span>{statusLabel}</span>
          </span>
        </div>

        {/* Left-Ruled Editorial Why Callout */}
        <div className="editorial-callout editorial-callout--accent">
          <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent-fg)', marginBottom: '3px' }}>
            {t('remedies.whyTitle')}
          </div>
          <p className="editorial-text" style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
            {whyText}
          </p>

          <button
            type="button"
            aria-expanded={showTech}
            onClick={() => setShowTech(s => !s)}
            className="quiet-link-btn"
            style={{ marginTop: '6px', padding: '2px 0', fontSize: '0.74rem' }}
          >
            {showTech ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            <span>{showTech ? t('common.hideTechnical') : t('remedies.technicalFactors')}</span>
          </button>

          {showTech && (
            <div className="fade-in" style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-hairline)', fontSize: '0.78rem' }}>
              <div className="info-row">
                <span className="label">{isMr ? 'भाव व रास' : 'House & Sign'}</span>
                <span className="value font-mono">H{pos.house} ({formatSign(pos.sign)})</span>
              </div>
              <div className="info-row">
                <span className="label">{isMr ? 'ग्रह बल (Dignity)' : 'Dignity'}</span>
                <span className="value">{formatDignity(pos.dignity)}</span>
              </div>
              <div className="info-row">
                <span className="label">{isMr ? 'कार्यात्मक स्वभाव' : 'Functional Role'}</span>
                <span className="value">{analysis.functionalNature}</span>
              </div>
              <div className="info-row">
                <span className="label">{isMr ? 'एकूण सामर्थ्य गुण' : 'Strength Score'}</span>
                <span className="value font-mono">{analysis.strengthScore}/100 ({analysis.strengthLevel})</span>
              </div>
              {pos.isRetrograde && (
                <div className="info-row">
                  <span className="label">{isMr ? 'गती' : 'Motion'}</span>
                  <span className="value" style={{ color: 'var(--accent-fg)' }}>℞ {isMr ? 'वक्री' : 'Retrograde'}</span>
                </div>
              )}
              {pos.isCombust && (
                <div className="info-row">
                  <span className="label">{isMr ? 'अस्त स्थिती' : 'Combustion'}</span>
                  <span className="value" style={{ color: 'var(--semantic-challenging-fg)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Flame size={11} strokeWidth={1.75} />
                    <span>{isMr ? 'अस्त (सूर्याजवळ)' : 'Combust'}</span>
                  </span>
                </div>
              )}
              {analysis.isAfflicted && (
                <div className="info-row">
                  <span className="label">{isMr ? 'आव्हानात्मक दृष्टी' : 'Afflictions'}</span>
                  <span className="value" style={{ color: 'var(--semantic-challenging-fg)' }}>{isMr ? 'क्रूर ग्रहांचा प्रभाव' : 'Malefic aspects present'}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. Flush 3-Column Hairline Traditional Remedies Matrix */}
      <div className="remedy-grid-3">
        {guide?.remedies.map((remedy: RemedyItem, idx: number) => (
          <RemedyCell key={remedy.id} remedy={remedy} index={idx + 1} />
        ))}
      </div>
    </div>
  );
}

// ─── Sub-Component: Flush Hairline Remedy Cell ────────────────────────────────

function RemedyCell({ remedy, index }: { remedy: RemedyItem; index: number }) {
  const { language, t } = useLanguage();
  const isMr = language === 'mr';

  const title = isMr ? remedy.title.mr : remedy.title.en;
  const action = isMr ? remedy.action.mr : remedy.action.en;
  const timing = isMr ? remedy.timing.mr : remedy.timing.en;
  const rationale = isMr ? remedy.rationale.mr : remedy.rationale.en;

  const renderCategoryIcon = (category: string) => {
    switch (category) {
      case 'devotion': return <Flame size={12} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />;
      case 'service': return <HeartHandshake size={12} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />;
      case 'lifestyle': return <Leaf size={12} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />;
      case 'charity': return <Gift size={12} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />;
      default: return <Leaf size={12} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />;
    }
  };

  return (
    <div className="remedy-cell">
      <div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '6px' }}>
          <span className="font-mono" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-fg)', flexShrink: 0 }}>
            0{index}
          </span>
          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: 1.35 }}>
            {title}
          </div>
        </div>

        <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.56 }}>
          {action}
        </p>
      </div>

      <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
          <Clock size={12} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span><strong style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{t('remedies.timing')}:</strong> {timing}</span>
        </div>
        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
          <span style={{ flexShrink: 0, marginTop: '2px', display: 'inline-flex' }}>{renderCategoryIcon(remedy.category)}</span>
          <span><strong style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{t('remedies.rationale')}:</strong> {rationale}</span>
        </div>
      </div>
    </div>
  );
}
