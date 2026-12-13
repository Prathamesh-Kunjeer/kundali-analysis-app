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
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Unified 3-Column Dosha Status Strip */}
      <div className="kpi-strip kpi-strip--3">
        {doshas.map(d => {
          const name = isMr ? (d.nameMr || d.name) : d.name;
          const isActive = d.isPresent && !d.isCancelled;
          const statusText = !d.isPresent
            ? (isMr ? 'दोष नाही' : 'Not Present')
            : d.isCancelled
            ? (isMr ? 'दोषभंग (निवारित)' : 'Cancelled')
            : (isMr ? `उपस्थित — ${getSeverityLabel(d.severity)}` : `Present — ${d.severity}`);

          return (
            <div key={d.id} className="kpi-cell">
              <div className="kpi-label">{name}</div>
              <div
                className="kpi-value"
                style={{
                  fontSize: '0.94rem',
                  color: isActive ? 'var(--semantic-challenging-fg)' : 'var(--semantic-supportive-fg)',
                }}
              >
                {statusText}
              </div>
            </div>
          );
        })}
      </div>

      {/* Unified Flat Hairline Accordion List */}
      <div className="dasha-accordion-list">
        {doshas.map(d => (
          <DoshaRow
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

function DoshaRow({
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
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <CheckCircle2 size={11} strokeWidth={1.75} />
          <span>{isMr ? 'दोष नाही' : 'Not Present'}</span>
        </span>
      );
    }
    if (dosha.isCancelled) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <ShieldCheck size={11} strokeWidth={1.75} />
          <span>{isMr ? 'दोषभंग' : 'Cancelled'}</span>
        </span>
      );
    }
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <AlertTriangle size={11} strokeWidth={1.75} />
        <span>{isMr ? `${getSeverityLabel(dosha.severity)} तीव्रता` : `${dosha.severity} Severity`}</span>
      </span>
    );
  };

  const description = isMr ? (dosha.descriptionMr || dosha.description) : dosha.description;
  const effects = isMr ? (dosha.effectsMr || dosha.effects) : dosha.effects;
  const cancellations = isMr ? (dosha.cancellationsMr || dosha.cancellations) : dosha.cancellations;
  const remedies = isMr ? (dosha.remediesMr || dosha.remedies) : dosha.remedies;

  return (
    <div className={`dasha-accordion-item ${isActive ? 'is-current' : ''}`}>
      <button
        type="button"
        className="accordion-trigger"
        aria-expanded={isExpanded}
        onClick={onToggle}
        style={{ padding: '15px 18px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', minWidth: 0 }}>
          <span style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
            {name}
          </span>
          <span className={`badge ${badgeClass}`} style={{ fontSize: '0.68rem' }}>
            {renderBadgeContent()}
          </span>
        </div>
        <span style={{
          color: 'var(--text-muted)',
          transition: 'transform 0.2s',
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
        <div
          className="fade-in"
          style={{
            borderTop: '1px solid var(--border-hairline)',
            padding: '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {/* Analysis */}
          <div className="editorial-callout">
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '4px' }}>
              {isMr ? 'सखोल विश्लेषण' : 'Analysis'}
            </div>
            <p className="editorial-text" style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {description}
            </p>
          </div>

          {/* Effects / Status */}
          <div className={`editorial-callout ${isActive ? 'editorial-callout--challenging' : 'editorial-callout--supportive'}`}>
            <div style={{
              fontSize: '0.68rem',
              color: isActive ? 'var(--semantic-challenging-fg)' : 'var(--semantic-supportive-fg)',
              fontWeight: 700,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              marginBottom: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}>
              {isActive ? (
                <>
                  <AlertTriangle size={12} strokeWidth={1.75} />
                  <span>{isMr ? 'संभाव्य प्रभाव व फळ' : 'Effects'}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={12} strokeWidth={1.75} />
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
            <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border-hairline)' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px' }}>
                {isMr ? 'लागू झालेले दोषभंग व परिहार नियम' : 'Cancellation Rules Applied'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {cancellations.map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <Check size={13} strokeWidth={2} style={{ color: 'var(--semantic-supportive-fg)', flexShrink: 0, marginTop: '3px' }} />
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{c}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Remedies */}
          {remedies.length > 0 && (
            <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border-hairline)' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--accent-fg)', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Leaf size={12} strokeWidth={1.75} />
                <span>{isMr ? 'पारंपरिक वैदिक उपाय' : 'Traditional Remedies'}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {remedies.map((r, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <span className="font-mono" style={{ color: 'var(--accent-fg)', fontSize: '0.74rem', flexShrink: 0, marginTop: '2px' }}>
                      0{i + 1}
                    </span>
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{r}</span>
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
