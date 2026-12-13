import React, { useState } from 'react';
import type { KundaliChart, DoshaResult } from '../../core/models';
import { useLanguage } from '../../context/LanguageContext';
import { CheckCircle2, ShieldCheck, AlertTriangle, ChevronDown, Check, Leaf } from 'lucide-react';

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
      <div className="kpi-strip kpi-strip--3" style={{ marginBottom: '1.25rem' }}>
        {doshas.map(d => {
          const name = isMr ? (d.nameMr || d.name) : d.name;
          const isActive = d.isPresent && !d.isCancelled;
          const statusText = !d.isPresent
            ? (isMr ? 'दोष नाही' : 'Not Present')
            : d.isCancelled
            ? (isMr ? 'दोषभंग (निवारित)' : 'Cancelled')
            : (isMr ? `दोष उपस्थित — ${getSeverityLabel(d.severity)}` : `Present — ${d.severity}`);

          return (
            <div key={d.id} className="kpi-cell">
              <div className="kpi-label">{name}</div>
              <div
                className="kpi-value"
                style={{
                  fontSize: '0.96rem',
                  color: isActive ? 'var(--semantic-challenging-fg)' : 'var(--semantic-supportive-fg)',
                }}
              >
                {statusText}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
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
  const badgeClass = !dosha.isPresent
    ? 'badge-supportive'
    : dosha.isCancelled
    ? 'badge-supportive'
    : dosha.severity === 'High'
    ? 'badge-challenging'
    : 'badge-gold';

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
          <ShieldCheck size={11} />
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
    <div className="accordion-card">
      <button
        type="button"
        className="accordion-trigger"
        aria-expanded={isExpanded}
        onClick={onToggle}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', minWidth: 0 }}>
          <span style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
            {name}
          </span>
          <span className={`badge ${badgeClass}`} style={{ fontSize: '0.7rem' }}>
            {renderBadgeContent()}
          </span>
        </div>
        <span style={{
          color: 'var(--text-muted)',
          transition: 'transform 0.2s',
          transform: isExpanded ? 'rotate(180deg)' : 'none',
          padding: '0.2rem',
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
        }}>
          <ChevronDown size={15} />
        </span>
      </button>

      {isExpanded && (
        <div className="accordion-body fade-in">
          {/* Description */}
          <div style={{ background: 'var(--surface-overlay)', border: '1px solid var(--border-subtle)', padding: '0.8rem 0.95rem', borderRadius: 'var(--radius-sm)', marginBottom: '0.75rem' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
              {isMr ? 'सखोल विश्लेषण' : 'Analysis'}
            </div>
            <p className="editorial-text" style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {description}
            </p>
          </div>

          {/* Effects */}
          <div style={{
            background: isActive ? 'var(--semantic-challenging-bg)' : 'var(--semantic-supportive-bg)',
            border: `1px solid ${isActive ? 'var(--semantic-challenging-border)' : 'var(--semantic-supportive-border)'}`,
            borderRadius: 'var(--radius-sm)',
            padding: '0.8rem 0.95rem',
            marginBottom: (cancellations.length > 0 || remedies.length > 0) ? '0.75rem' : 0,
          }}>
            <div style={{
              fontSize: '0.7rem',
              color: isActive ? 'var(--semantic-challenging-fg)' : 'var(--semantic-supportive-fg)',
              fontWeight: 700,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              marginBottom: '0.3rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}>
              {isActive ? (
                <>
                  <AlertTriangle size={12} />
                  <span>{isMr ? 'संभाव्य प्रभाव व फळ' : 'Effects'}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={12} />
                  <span>{isMr ? 'सद्यस्थिती' : 'Status'}</span>
                </>
              )}
            </div>
            <p className="editorial-text" style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
              {effects}
            </p>
          </div>

          {/* Cancellations */}
          {cancellations.length > 0 && (
            <div style={{ marginBottom: remedies.length > 0 ? '0.75rem' : 0, padding: '0.25rem 0.1rem' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '0.45rem' }}>
                {isMr ? 'लागू झालेले दोषभंग व परिहार नियम' : 'Cancellation Rules Applied'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {cancellations.map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <Check size={14} style={{ color: 'var(--semantic-supportive-fg)', flexShrink: 0, marginTop: '0.18rem' }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{c}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Remedies */}
          {remedies.length > 0 && (
            <div style={{ background: 'var(--surface-overlay)', border: '1px solid var(--border-brand)', borderRadius: 'var(--radius-sm)', padding: '0.8rem 0.95rem' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--brand-400)', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Leaf size={12} />
                <span>{isMr ? 'पारंपरिक वैदिक उपाय' : 'Remedies'}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {remedies.map((r, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <span style={{ color: 'var(--brand-400)', fontSize: '0.8rem', flexShrink: 0, marginTop: '0.1rem' }}>•</span>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{r}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
