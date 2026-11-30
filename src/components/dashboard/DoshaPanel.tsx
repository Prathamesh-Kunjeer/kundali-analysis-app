import React, { useState } from 'react';
import type { KundaliChart, DoshaResult } from '../../core/models';
import { useLanguage } from '../../context/LanguageContext';
import { CheckCircle2, Sparkles, AlertTriangle, ChevronDown, Check, Leaf } from 'lucide-react';

interface Props { chart: KundaliChart; }

export default function DoshaPanel({ chart }: Props) {
  const { language } = useLanguage();
  const [expanded, setExpanded] = useState<string | null>('manglik');
  const { doshas } = chart;
  const isMr = language === 'mr';

  const getSeverityLabel = (severity: string) => {
    if (isMr) {
      if (severity === 'High') return 'तीव्र';
      if (severity === 'Medium') return 'मध्यम';
      if (severity === 'Low') return 'सौम्य';
      if (severity === 'Cancelled') return 'दोषभंग';
    }
    return severity;
  };

  return (
    <div className="fade-in">
      <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
        {doshas.map(d => {
          const name = isMr ? (d.nameMr || d.name) : d.name;
          const statusText = !d.isPresent
            ? (isMr ? 'दोष नाही' : 'Not Present')
            : d.isCancelled
            ? (isMr ? 'दोषभंग (निवारित)' : 'Cancelled')
            : (isMr ? `दोष उपस्थित — ${getSeverityLabel(d.severity)}` : `Present — ${d.severity}`);

          return (
            <div key={d.id} className="stat-card" style={{ borderLeft: `3px solid ${d.isPresent && !d.isCancelled ? 'var(--semantic-challenging-fg)' : 'var(--semantic-supportive-fg)'}` }}>
              <div className="stat-label">{name}</div>
              <div className="stat-value" style={{ fontSize: '0.95rem', color: d.isPresent && !d.isCancelled ? 'var(--semantic-challenging-fg)' : 'var(--semantic-supportive-fg)' }}>
                {statusText}
              </div>
            </div>
          );
        })}
      </div>

      {doshas.map(d => (
        <DoshaCard
          key={d.id}
          dosha={d}
          isExpanded={expanded === d.id}
          onToggle={() => setExpanded(expanded === d.id ? null : d.id)}
          isMr={isMr}
          getSeverityLabel={getSeverityLabel}
        />
      ))}
    </div>
  );
}

function DoshaCard({
  dosha,
  isExpanded,
  onToggle,
  isMr,
  getSeverityLabel,
}: {
  dosha: DoshaResult;
  isExpanded: boolean;
  onToggle: () => void;
  isMr: boolean;
  getSeverityLabel: (s: string) => string;
}) {
  const isActive = dosha.isPresent && !dosha.isCancelled;
  const borderColor = !dosha.isPresent
    ? 'var(--semantic-supportive-fg)'
    : dosha.isCancelled
    ? 'var(--semantic-supportive-fg)'
    : dosha.severity === 'High'
    ? 'var(--semantic-challenging-fg)'
    : 'var(--brand-400)';

  const name = isMr ? (dosha.nameMr || dosha.name) : dosha.name;

  const renderBadgeContent = () => {
    if (!dosha.isPresent) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
          <CheckCircle2 size={11} />
          <span>{isMr ? 'दोष नाही' : 'Not Present'}</span>
        </span>
      );
    }
    if (dosha.isCancelled) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
          <Sparkles size={11} />
          <span>{isMr ? 'दोषभंग' : 'Cancelled'}</span>
        </span>
      );
    }
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
        <AlertTriangle size={11} />
        <span>{isMr ? `${getSeverityLabel(dosha.severity)} तीव्रता` : `${dosha.severity} Severity`}</span>
      </span>
    );
  };

  const description = isMr ? (dosha.descriptionMr || dosha.description) : dosha.description;
  const effects = isMr ? (dosha.effectsMr || dosha.effects) : dosha.effects;
  const cancellations = isMr ? (dosha.cancellationsMr || dosha.cancellations) : dosha.cancellations;
  const remedies = isMr ? (dosha.remediesMr || dosha.remedies) : dosha.remedies;

  return (
    <div
      className="yoga-card"
      style={{ borderLeft: `3.5px solid ${borderColor}`, cursor: 'pointer', marginBottom: '0.75rem' }}
      onClick={onToggle}
    >
      <div className="flex justify-between items-center">
        <div>
          <div className="yoga-title" style={{ fontWeight: 700 }}>{name}</div>
          <div className="flex gap-2 mt-1">
            <span className="badge" style={{ background: borderColor + '22', color: borderColor, border: `1px solid ${borderColor}66`, fontSize: '0.68rem' }}>
              {renderBadgeContent()}
            </span>
          </div>
        </div>
        <span style={{ color: 'var(--text-muted)', transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'none', padding: '0.25rem', display: 'flex', alignItems: 'center' }}>
          <ChevronDown size={14} />
        </span>
      </div>

      {isExpanded && (
        <div className="fade-in" style={{ marginTop: '1rem' }}>
          {/* Description */}
          <div style={{ background: 'var(--surface-overlay)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', marginBottom: '0.75rem' }}>
            <div className="text-xs text-muted mb-1" style={{ fontWeight: 700, letterSpacing: '0.04em' }}>
              {isMr ? 'सखोल विश्लेषण' : 'ANALYSIS'}
            </div>
            <p className="text-sm editorial-text" style={{ margin: 0, lineHeight: 1.6 }}>{description}</p>
          </div>

          {/* Effects */}
          <div style={{
            background: isActive ? 'rgba(198,40,40,0.06)' : 'rgba(38,166,154,0.06)',
            border: `1px solid ${isActive ? 'rgba(198,40,40,0.25)' : 'rgba(38,166,154,0.25)'}`,
            borderRadius: 'var(--radius-sm)',
            padding: '0.75rem 0.9rem',
            marginBottom: '0.75rem',
          }}>
            <div className="text-xs mb-1" style={{ color: isActive ? 'var(--semantic-challenging-fg)' : 'var(--semantic-supportive-fg)', fontWeight: 700, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              {isActive ? (
                <>
                  <AlertTriangle size={12} />
                  <span>{isMr ? 'संभाव्य प्रभाव व फळ' : 'EFFECTS'}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={12} />
                  <span>{isMr ? 'सद्यस्थिती' : 'STATUS'}</span>
                </>
              )}
            </div>
            <p className="text-sm editorial-text" style={{ margin: 0, lineHeight: 1.6 }}>{effects}</p>
          </div>

          {/* Cancellations */}
          {cancellations.length > 0 && (
            <div style={{ marginBottom: '0.75rem' }}>
              <div className="text-xs text-muted mb-2" style={{ fontWeight: 700, letterSpacing: '0.04em' }}>
                {isMr ? 'लागू झालेले दोषभंग व परिहार नियम' : 'CANCELLATION RULES APPLIED'}
              </div>
              {cancellations.map((c, i) => (
                <div key={i} className="flex items-center gap-2 mb-1">
                  <Check size={13} style={{ color: 'var(--semantic-supportive-fg)', flexShrink: 0 }} />
                  <span className="text-sm">{c}</span>
                </div>
              ))}
            </div>
          )}

          {/* Remedies */}
          {remedies.length > 0 && (
            <div style={{ background: 'var(--brand-glow)', border: '1px solid var(--border-brand)', borderRadius: 'var(--radius-sm)', padding: '0.75rem 0.9rem' }}>
              <div className="text-xs text-gold mb-2" style={{ fontWeight: 700, letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Leaf size={12} />
                <span>{isMr ? 'पारंपरिक वैदिक उपाय' : 'REMEDIES'}</span>
              </div>
              {remedies.map((r, i) => (
                <div key={i} className="flex items-start gap-2 mb-1">
                  <span style={{ color: 'var(--brand-400)', fontSize: '0.8rem', flexShrink: 0, marginTop: 2 }}>•</span>
                  <span className="text-sm">{r}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
