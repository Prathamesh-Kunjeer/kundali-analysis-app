import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { KundaliChart, BirthData } from './core/models';
import { calculateKundali } from './core/calculator';
import BirthForm from './components/BirthForm';
import ThemeToggle from './components/ThemeToggle';
import LanguageToggle from './components/LanguageToggle';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import {
  loadProfiles, createProfile, updateProfile, deleteProfile,
  getLastProfileId, setLastProfileId, clearLastProfileId,
  type Profile,
} from './utils/profiles';
import { auditAndRemediateProfile } from './utils/locationValidator';
import {
  Compass,
  Orbit,
  Globe,
  Clock,
  Award,
  Grid,
  Landmark,
  Table,
  Layers,
  Activity,
  Eye,
  Flame,
  AlertTriangle,
  Leaf,
  Sparkles,
  User,
  ChevronDown,
  Edit3,
  BarChart2,
  Trash2,
  X,
  Check,
  Calendar,
  MapPin,
  BookmarkCheck,
} from 'lucide-react';

// Tabs
import Overview       from './components/dashboard/Overview';
import PlanetEffects  from './components/dashboard/PlanetEffects';
import type { PlanetName } from './core/planetDeepDive';
import YogaList       from './components/dashboard/YogaList';
import CurrentSky     from './components/dashboard/CurrentSky';
import KundaliCharts  from './components/charts/KundaliCharts';
import AspectMatrix   from './components/dashboard/AspectMatrix';
import HouseGrid      from './components/dashboard/HouseGrid';
import DashaTimeline  from './components/dashboard/DashaTimeline';
import DoshaPanel     from './components/dashboard/DoshaPanel';
import Panchang       from './components/dashboard/Panchang';
import PlanetTable    from './components/dashboard/PlanetTable';
import DivisionalCharts from './components/charts/DivisionalCharts';
import RemediesTab   from './components/dashboard/RemediesTab';

// ─── Workspace and Sub-tab config ─────────────────────────────────────────────

export type Workspace = 'overview' | 'kundali' | 'planets' | 'timing' | 'yogas';
export type KundaliSubTab = 'chart' | 'houses' | 'planets' | 'varga';
export type PlanetsSubTab = 'effects' | 'drishti';
export type TimingSubTab  = 'sky' | 'dasha' | 'panchang';
export type YogasSubTab   = 'yogas' | 'doshas' | 'remedies';

// ─── Profile Manager UI ───────────────────────────────────────────────────────

interface ProfileManagerProps {
  profiles: Profile[];
  activeId: string | null;
  onSelect: (p: Profile) => void;
  onCreate: (name: string, birth: BirthData) => void;
  onEdit:   (id: string, name: string, birth: BirthData) => void;
  onDelete: (id: string) => void;
  onClose:  () => void;
}

function ProfileManager({ profiles, activeId, onSelect, onCreate, onEdit, onDelete, onClose }: ProfileManagerProps) {
  const { t } = useLanguage();
  const [showForm, setShowForm]   = useState(profiles.length === 0);
  const [editing, setEditing]     = useState<Profile | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [newName, setNewName]     = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function formatDate(iso: string) {
    try {
      const d = new Date(iso + 'T00:00:00');
      return d.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
    } catch { return iso; }
  }

  return (
    <div className="profile-modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="profile-modal" role="dialog" aria-modal="true" aria-label={t('profile.title')}>
        {/* Header */}
        <div className="profile-modal-header">
          <h3 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)', margin: 0 }}>{t('profile.title')}</h3>
          <button type="button" className="btn btn-ghost" style={{ minHeight: 32, padding: '4px 8px' }} onClick={onClose} aria-label="Close">
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <div className="profile-modal-body">
          {/* Profile rows */}
          {profiles.length > 0 ? (
            <div style={{ marginBottom: '16px' }}>
              {profiles.map(p => (
                <div key={p.id} className={`profile-row-item ${p.id === activeId ? 'is-active' : ''}`}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: p.id === activeId ? 'var(--accent-fg)' : 'var(--text-primary)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {p.id === activeId && <Check size={14} strokeWidth={2.5} style={{ flexShrink: 0 }} />}
                      <span className="truncate">{p.name}</span>
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {formatDate(p.birth.dob)} · {p.birth.tob} · {[p.birth.cityName, p.birth.state, p.birth.country].filter(Boolean).join(', ')}
                      {p.locationNeedsVerification && (
                        <span style={{ color: 'var(--danger-fg)', fontWeight: 600, marginLeft: '6px' }}>
                          · Needs check
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0, alignItems: 'center' }}>
                    <button type="button" className="btn btn-secondary" style={{ fontSize: '0.76rem', minHeight: 32, padding: '4px 10px' }}
                      onClick={() => { onSelect(p); onClose(); }}>{t('profile.open')}</button>
                    <button type="button" className="btn btn-ghost" style={{ minHeight: 32, padding: '4px 8px' }}
                      onClick={() => { setEditing(p); setNewName(p.name); setShowForm(true); }}
                      aria-label="Edit profile"
                      title={t('header.edit')}
                    >
                      <Edit3 size={13} strokeWidth={1.75} />
                    </button>
                    {confirmId === p.id ? (
                      <>
                        <button type="button" className="btn btn-danger" style={{ fontSize: '0.74rem', minHeight: 32, padding: '4px 10px' }}
                          onClick={() => { onDelete(p.id); setConfirmId(null); }}>{t('profile.confirm')}</button>
                        <button type="button" className="btn btn-ghost" style={{ fontSize: '0.74rem', minHeight: 32, padding: '4px 8px' }}
                          onClick={() => setConfirmId(null)}>{t('profile.cancel')}</button>
                      </>
                    ) : (
                      <button type="button" className="btn btn-ghost" style={{ minHeight: 32, padding: '4px 8px', color: 'var(--danger-fg)' }}
                        onClick={() => setConfirmId(p.id)}
                        aria-label="Delete profile"
                      >
                        <Trash2 size={13} strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '20px 12px', marginBottom: '16px', background: 'var(--surface-overlay)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-hairline)' }}>
              <div className="empty-icon-tile" style={{ width: 40, height: 40, marginBottom: '10px' }}>
                <User size={18} strokeWidth={1.6} />
              </div>
              <p style={{ fontSize: '0.82rem' }}>{t('profile.empty')}</p>
            </div>
          )}

          {/* Create new profile button */}
          {!showForm && (
            <button type="button" className="btn btn-secondary w-full"
              onClick={() => { setEditing(null); setNewName(''); setShowForm(true); }}>
              {t('profile.new')}
            </button>
          )}

          {/* Inline birth form for create/edit */}
          {showForm && (
            <div style={{ borderTop: profiles.length > 0 ? '1px solid var(--border-hairline)' : 'none', paddingTop: profiles.length > 0 ? '16px' : 0 }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '12px' }}>
                {editing ? `${t('profile.edit')} — ${editing.name}` : t('profile.new')}
              </div>
              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">{t('profile.name')}</label>
                <input className="form-control" value={newName} onChange={e => setNewName(e.target.value)}
                  placeholder="e.g. My Chart, Mum, Ravi…" />
              </div>
              <BirthForm
                key={editing?.id ?? 'new'}
                initialData={editing?.birth}
                onCalculate={(birth) => {
                  const name = newName.trim() || birth.name || 'Profile';
                  if (editing) {
                    onEdit(editing.id, name, birth);
                  } else {
                    onCreate(name, birth);
                  }
                  setShowForm(false);
                  setEditing(null);
                }}
                isLoading={false}
                submitLabel={editing ? t('profile.update') : t('profile.save')}
                hideTitle
              />
              <button type="button" className="btn btn-ghost w-full mt-2"
                onClick={() => { setShowForm(false); setEditing(null); }}>{t('profile.cancel')}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Profiles Workspace (Full-page Desktop View) ──────────────────────────────

function ProfilesWorkspace({
  profiles,
  activeId,
  onSelect,
  onCreate,
  onEdit,
  onDelete,
}: {
  profiles: Profile[];
  activeId: string | null;
  onSelect: (p: Profile) => void;
  onCreate: (name: string, birth: BirthData) => void;
  onEdit:   (id: string, name: string, birth: BirthData) => void;
  onDelete: (id: string) => void;
}) {
  const { t } = useLanguage();
  const [showForm, setShowForm]   = useState(profiles.length === 0);
  const [editing, setEditing]     = useState<Profile | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [newName, setNewName]     = useState('');

  function formatDate(iso: string) {
    try {
      const d = new Date(iso + 'T00:00:00');
      return d.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
    } catch { return iso; }
  }

  return (
    <div className="fade-in">
      {/* Header Banner */}
      <div className="card card-gold" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={22} color="var(--brand-400)" />
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              {t('header.profiles')} — Kundali Library
            </h2>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Manage saved birth charts, switch active horoscope, or onboard a new profile.
          </p>
        </div>
        {!showForm && (
          <button
            className="btn btn-primary"
            onClick={() => { setEditing(null); setNewName(''); setShowForm(true); }}
            style={{ fontSize: '0.88rem' }}
          >
            + {t('profile.new')}
          </button>
        )}
      </div>

      {/* Inline Onboarding / Edit Mode */}
      {showForm && (
        <div className="card card-hero fade-in" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
            <div>
              <span style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--brand-400)', fontWeight: 700 }}>
                {editing ? 'Update Profile' : 'New Horoscope Onboarding'}
              </span>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0.15rem 0 0', color: 'var(--text-primary)' }}>
                {editing ? `${t('profile.edit')} — ${editing.name}` : t('profile.new')}
              </h3>
            </div>
            <button className="btn btn-ghost inline-flex items-center gap-1.5" onClick={() => { setShowForm(false); setEditing(null); }}>
              <X size={14} /> {t('profile.cancel')}
            </button>
          </div>

          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label">{t('profile.name')}</label>
            <input
              className="form-control"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="e.g. My Chart, Mother, Ravi…"
            />
          </div>

          <BirthForm
            key={editing?.id ?? 'new-profile'}
            initialData={editing?.birth}
            onCalculate={(birth) => {
              const name = newName.trim() || birth.name || 'Profile';
              if (editing) {
                onEdit(editing.id, name, birth);
              } else {
                onCreate(name, birth);
              }
              setShowForm(false);
              setEditing(null);
            }}
            isLoading={false}
            submitLabel={editing ? t('profile.update') : t('profile.save')}
            hideTitle
          />
        </div>
      )}

      {/* Profiles Grid */}
      {profiles.length > 0 ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '1.25rem',
        }}>
          {profiles.map(p => {
            const isActive = p.id === activeId;
            return (
              <div
                key={p.id}
                className="card card-interactive"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  border: isActive ? '1.5px solid var(--border-gold)' : undefined,
                  background: isActive ? 'linear-gradient(180deg, var(--brand-glow) 0%, var(--surface-raised) 100%)' : undefined,
                }}
              >
                <div>
                  {/* Card Top */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: '50%',
                        background: 'var(--brand-glow)', border: '1.5px solid var(--border-gold)',
                        display: 'grid', placeItems: 'center', fontSize: '1.1rem', color: 'var(--brand-400)',
                        fontWeight: 700,
                      }}>
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>
                          {p.name}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {p.birth.gender ? `${p.birth.gender.charAt(0).toUpperCase() + p.birth.gender.slice(1)} · ` : ''}ID: {p.id.slice(0, 6)}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      {p.locationNeedsVerification && (
                        <span className="badge badge-crimson inline-flex items-center gap-1" style={{ fontSize: '0.68rem' }}>
                          <AlertTriangle size={11} /> Needs check
                        </span>
                      )}
                      {isActive && (
                        <span className="badge badge-gold inline-flex items-center gap-1" style={{ fontSize: '0.72rem' }}>
                          <Check size={11} /> Active
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Profile Details List */}
                  <div style={{ background: 'var(--surface-overlay)', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div className="info-row">
                      <span className="label flex items-center gap-1.5"><Calendar size={13} /> {t('form.dob')}</span>
                      <span className="value">{formatDate(p.birth.dob)}</span>
                    </div>
                    <div className="info-row">
                      <span className="label flex items-center gap-1.5"><Clock size={13} /> {t('form.tob')}</span>
                      <span className="value">{p.birth.tob}</span>
                    </div>
                    <div className="info-row">
                      <span className="label flex items-center gap-1.5"><MapPin size={13} /> {t('form.birthPlace')}</span>
                      <span className="value" style={{ maxWidth: 160, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {[p.birth.cityName, p.birth.state, p.birth.country].filter(Boolean).join(', ')}
                      </span>
                    </div>
                    <div className="info-row">
                      <span className="label flex items-center gap-1.5"><Globe size={13} /> Coordinates</span>
                      <span className="value" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                        {p.birth.latitude.toFixed(2)}°, {p.birth.longitude.toFixed(2)}°
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  gap: '0.5rem', marginTop: '1rem', paddingTop: '0.75rem',
                  borderTop: '1px solid var(--border-subtle)',
                }}>
                  <button
                    className="btn btn-primary inline-flex items-center justify-center gap-1.5"
                    style={{ flex: 1, fontSize: '0.82rem', padding: '0.45rem 0.75rem' }}
                    onClick={() => onSelect(p)}
                  >
                    <Sparkles size={14} /> {t('profile.open')}
                  </button>

                  <button
                    className="btn btn-secondary inline-flex items-center justify-center"
                    style={{ fontSize: '0.82rem', padding: '0.45rem 0.65rem' }}
                    onClick={() => { setEditing(p); setNewName(p.name); setShowForm(true); }}
                    title={t('profile.edit')}
                  >
                    <Edit3 size={13} />
                  </button>

                  {confirmId === p.id ? (
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button
                        className="btn"
                        style={{ fontSize: '0.75rem', padding: '0.45rem 0.55rem', background: 'var(--danger-fg)', color: '#fff', border: 'none', borderRadius: 'var(--radius-xs)', cursor: 'pointer' }}
                        onClick={() => { onDelete(p.id); setConfirmId(null); }}
                      >
                        {t('profile.confirm')}
                      </button>
                      <button className="btn btn-ghost inline-flex items-center justify-center" style={{ fontSize: '0.75rem', padding: '0.45rem 0.45rem' }} onClick={() => setConfirmId(null)}>
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn btn-ghost inline-flex items-center justify-center"
                      style={{ fontSize: '0.82rem', padding: '0.45rem 0.65rem', color: 'var(--danger-fg)' }}
                      onClick={() => setConfirmId(p.id)}
                      title="Delete profile"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        !showForm && (
          <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
              <User size={40} color="var(--brand-400)" />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.4rem' }}>
              {t('profile.empty')}
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: 420, marginInline: 'auto', marginBottom: '1.25rem' }}>
              Create a profile to save personal details and quickly explore birth charts anytime.
            </p>
            <button className="btn btn-primary" onClick={() => { setEditing(null); setNewName(''); setShowForm(true); }}>
              + {t('profile.new')}
            </button>
          </div>
        )
      )}
    </div>
  );
}

// ─── Save prompt (appears after first calculation when no profile saved) ──────

function SavePrompt({ birth, onSave, onDismiss }: { birth: BirthData; onSave: (name: string) => void; onDismiss: () => void }) {
  const { t } = useLanguage();
  const [name, setName] = useState(birth.name || '');
  return (
    <div className="save-prompt-bar">
      <div className="save-prompt-field">
        <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <BookmarkCheck size={15} style={{ color: 'var(--accent-fg)', flexShrink: 0 }} />
          <span>{t('form.saveProfilePrompt')}</span>
        </div>
        <input className="form-control" style={{ fontSize: '0.84rem', minHeight: 36, padding: '6px 10px' }}
          value={name} onChange={e => setName(e.target.value)} placeholder="Profile name…" />
      </div>
      <div className="save-prompt-actions">
        <button type="button" className="btn btn-secondary"
          onClick={() => onSave(name.trim() || birth.name || 'My Chart')}>{t('form.saveProfileBtn')}</button>
        <button type="button" className="btn btn-ghost" onClick={onDismiss}>{t('form.dismiss')}</button>
      </div>
    </div>
  );
}

// ─── AppContent ────────────────────────────────────────────────────────────────

function AppContent() {
  const { t, language } = useLanguage();

  // Profile state
  const [profiles,   setProfiles]   = useState<Profile[]>(() => loadProfiles());
  const [activeProf, setActiveProf] = useState<Profile | null>(null);
  const [showMgr,    setShowMgr]    = useState(false);
  const [showSave,   setShowSave]   = useState(false);
  const pendingBirth = useRef<BirthData | null>(null);

  // Chart state & 5 Core Workspaces
  const [chart,     setChart]     = useState<KundaliChart | null>(null);
  const [workspace, setWorkspace] = useState<Workspace>('overview');
  const [kundaliTab, setKundaliTab] = useState<KundaliSubTab>('chart');
  const [planetsTab, setPlanetsTab] = useState<PlanetsSubTab>('effects');
  const [timingTab,  setTimingTab]  = useState<TimingSubTab>('sky');
  const [yogasTab,   setYogasTab]   = useState<YogasSubTab>('yogas');
  const [selectedPlanetForEffects, setSelectedPlanetForEffects] = useState<PlanetName>('Sun');
  const [isLoading, setIsLoading] = useState(false);
  const [error,     setError]     = useState<string | null>(null);
  const [showForm,  setShowForm]  = useState(true);

  // Theme
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('jv-theme');
      if (saved) return saved === 'dark';
    } catch {
      // Ignore storage access errors in restricted contexts
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    try {
      localStorage.setItem('jv-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }, [isDark]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  // Auto-load last profile on mount
  useEffect(() => {
    const profs = loadProfiles();
    if (profs.length === 0) return;
    const lastId = getLastProfileId();
    const last   = lastId ? profs.find(p => p.id === lastId) : null;
    const target = last ?? profs[0];
    openProfile(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openProfile(p: Profile) {
    const audited = auditAndRemediateProfile(p).profile;
    setActiveProf(audited);
    setLastProfileId(audited.id);
    pendingBirth.current = null;
    setShowSave(false);
    setShowForm(false);
    setError(null);
    setIsLoading(true);
    setTimeout(() => {
      try {
        const c = calculateKundali(audited.birth);
        setChart(c);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Calculation error');
      } finally {
        setIsLoading(false);
      }
    }, 50);
  }

  const handleCalculate = useCallback((birth: BirthData) => {
    setIsLoading(true);
    setError(null);
    setTimeout(() => {
      try {
        const c = calculateKundali(birth);
        setChart(c);
        setShowForm(false);
        const hasSaved = profiles.some(p =>
          p.birth.dob === birth.dob &&
          p.birth.tob === birth.tob &&
          p.birth.latitude === birth.latitude &&
          p.birth.longitude === birth.longitude
        );
        if (!hasSaved && !activeProf) {
          pendingBirth.current = birth;
          setShowSave(true);
        } else {
          setShowSave(false);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to calculate chart');
      } finally {
        setIsLoading(false);
      }
    }, 50);
  }, [profiles, activeProf]);

  function handleSavePrompt(name: string) {
    if (!pendingBirth.current) return;
    const p = createProfile(name, pendingBirth.current);
    setProfiles(loadProfiles());
    setActiveProf(p);
    setLastProfileId(p.id);
    pendingBirth.current = null;
    setShowSave(false);
  }

  function handleCreate(name: string, birth: BirthData) {
    const p = createProfile(name, birth);
    setProfiles(loadProfiles());
    openProfile(p);
  }

  function handleEdit(id: string, name: string, birth: BirthData) {
    updateProfile(id, name, birth);
    const updated = loadProfiles();
    setProfiles(updated);
    if (activeProf?.id === id) {
      const p = updated.find(x => x.id === id);
      if (p) openProfile(p);
    }
  }

  function handleDelete(id: string) {
    deleteProfile(id);
    const updated = loadProfiles();
    setProfiles(updated);
    if (activeProf?.id === id) {
      clearLastProfileId();
      if (updated.length > 0) openProfile(updated[0]);
      else {
        setActiveProf(null);
        setChart(null);
        setShowForm(true);
      }
    }
  }

  // ─── Dynamic localized tab definitions ──────────────────────────────────────

  // ─── 5 Core Workspaces & Sub-Tab Configuration ───────────────────────────────

  const navigateTo = useCallback((target: string) => {
    setShowForm(false);
    switch (target) {
      case 'overview':
        setWorkspace('overview');
        break;
      case 'chart':
        setWorkspace('kundali');
        setKundaliTab('chart');
        break;
      case 'houses':
        setWorkspace('kundali');
        setKundaliTab('houses');
        break;
      case 'planets':
        setWorkspace('kundali');
        setKundaliTab('planets');
        break;
      case 'varga':
        setWorkspace('kundali');
        setKundaliTab('varga');
        break;
      case 'effects':
        setWorkspace('planets');
        setPlanetsTab('effects');
        break;
      case 'drishti':
        setWorkspace('planets');
        setPlanetsTab('drishti');
        break;
      case 'sky':
        setWorkspace('timing');
        setTimingTab('sky');
        break;
      case 'dasha':
        setWorkspace('timing');
        setTimingTab('dasha');
        break;
      case 'panchang':
        setWorkspace('timing');
        setTimingTab('panchang');
        break;
      case 'yogas':
        setWorkspace('yogas');
        setYogasTab('yogas');
        break;
      case 'doshas':
        setWorkspace('yogas');
        setYogasTab('doshas');
        break;
      case 'remedies':
        setWorkspace('yogas');
        setYogasTab('remedies');
        break;
      case 'profiles':
        setShowMgr(true);
        break;
      default:
        setWorkspace('overview');
    }
  }, []);

  const workspacesConfig: { id: Workspace; label: string; icon: React.ReactNode; desc: string }[] = [
    {
      id: 'overview',
      label: t('nav.overview'),
      icon: <Compass size={18} strokeWidth={1.75} />,
      desc: language === 'mr' ? 'मुख्य जीवन विषय व आधारस्तंभ' : 'Life Themes & Celestial Pillars',
    },
    {
      id: 'kundali',
      label: language === 'mr' ? 'कुंडली' : 'Kundali',
      icon: <Orbit size={18} strokeWidth={1.75} />,
      desc: language === 'mr' ? 'जन्म तक्ता, १२ भाव व वर्ग' : 'Birth Chart, 12 Houses & Vargas',
    },
    {
      id: 'planets',
      label: language === 'mr' ? 'ग्रह' : 'Planets',
      icon: <Globe size={18} strokeWidth={1.75} />,
      desc: language === 'mr' ? 'ग्रह सूक्ष्म परीक्षण व दृष्टी' : 'Planet Deep Dive & Drishti Matrix',
    },
    {
      id: 'timing',
      label: language === 'mr' ? 'कालचक्र' : 'Timing',
      icon: <Clock size={18} strokeWidth={1.75} />,
      desc: language === 'mr' ? 'थेट गोचर, महादशा व पंचांग' : 'Live Sky, Dasha & Panchang',
    },
    {
      id: 'yogas',
      label: language === 'mr' ? 'योग व उपाय' : 'Yogas',
      icon: <Award size={18} strokeWidth={1.75} />,
      desc: language === 'mr' ? 'राजयोग, दोष व वैदिक उपाय' : 'Raj Yogas, Doshas & Remedies',
    },
  ];

  const kundaliSubTabs: { id: KundaliSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'chart',   label: t('nav.birthChart'), icon: <Grid size={14} strokeWidth={1.75} /> },
    { id: 'houses',  label: t('nav.houses'),     icon: <Landmark size={14} strokeWidth={1.75} /> },
    { id: 'planets', label: t('nav.planets'),    icon: <Table size={14} strokeWidth={1.75} /> },
    { id: 'varga',   label: t('nav.varga'),      icon: <Layers size={14} strokeWidth={1.75} /> },
  ];

  const planetsSubTabs: { id: PlanetsSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'effects', label: language === 'mr' ? 'ग्रह सूक्ष्म परीक्षण' : 'Planet Deep Dive', icon: <Activity size={14} strokeWidth={1.75} /> },
    { id: 'drishti', label: t('nav.drishti'), icon: <Eye size={14} strokeWidth={1.75} /> },
  ];

  const timingSubTabs: { id: TimingSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'sky',      label: t('nav.currentSky'), icon: <Globe size={14} strokeWidth={1.75} /> },
    { id: 'dasha',    label: t('nav.dasha'),      icon: <Clock size={14} strokeWidth={1.75} /> },
    { id: 'panchang', label: t('nav.panchang'),   icon: <Flame size={14} strokeWidth={1.75} /> },
  ];

  const yogasSubTabs: { id: YogasSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'yogas',    label: t('nav.rajYogas'), icon: <Award size={14} strokeWidth={1.75} /> },
    { id: 'doshas',   label: t('nav.doshas'),   icon: <AlertTriangle size={14} strokeWidth={1.75} /> },
    { id: 'remedies', label: t('nav.remedies'), icon: <Leaf size={14} strokeWidth={1.75} /> },
  ];

  const activeWorkspaceMeta = workspacesConfig.find(w => w.id === workspace);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      {/* Profile manager overlay / sheet */}
      {showMgr && (
        <ProfileManager
          profiles={profiles}
          activeId={activeProf?.id ?? null}
          onSelect={(p) => { openProfile(p); }}
          onCreate={handleCreate}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onClose={() => setShowMgr(false)}
        />
      )}

      {/* ─── DESKTOP SIDEBAR (Streamlined 5 Workspaces) ───────────────────── */}
      <aside className="app-sidebar">
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="sidebar-brand-mark" aria-hidden="true">
            <Compass size={17} strokeWidth={1.75} />
          </div>
          <div className="sidebar-brand-text">
            <h1>{t('header.title')}</h1>
            <p>{t('header.subtitle')}</p>
          </div>
        </div>

        {/* 5 Workspaces Navigation */}
        <nav className="sidebar-nav" aria-label="Main Navigation">
          <div className="sidebar-nav-heading">Workspaces</div>
          {workspacesConfig.map(ws => {
            const isActive = workspace === ws.id && !showForm;
            return (
              <button
                key={ws.id}
                type="button"
                className={`sidebar-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setWorkspace(ws.id);
                  setShowForm(false);
                }}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="sidebar-item-icon" aria-hidden="true">{ws.icon}</span>
                <div className="sidebar-item-body">
                  <span className="sidebar-item-label">{ws.label}</span>
                  <span className="sidebar-item-desc">{ws.desc}</span>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Active Profile Switcher */}
        <div className="sidebar-profile-area">
          {activeProf ? (
            <button
              type="button"
              className="sidebar-profile-trigger"
              onClick={() => setShowMgr(true)}
              title={t('header.manageProfiles')}
            >
              <div className="sidebar-profile-meta">
                <div className="sidebar-profile-kicker">Active Kundali</div>
                <div className="sidebar-profile-name">{activeProf.name}</div>
              </div>
              <span className="sidebar-profile-action">
                Switch <ChevronDown size={13} strokeWidth={2} />
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary w-full"
              onClick={() => setShowMgr(true)}
            >
              <User size={14} strokeWidth={1.75} />
              <span>{t('header.profiles')} ({profiles.length})</span>
            </button>
          )}
        </div>

        {/* Sidebar Footer Controls */}
        <div className="sidebar-footer">
          <div className="sidebar-footer-controls">
            <LanguageToggle />
            <ThemeToggle isDark={isDark} onToggle={() => setIsDark(d => !d)} />
          </div>
        </div>
      </aside>

      {/* ─── MAIN VIEWPORT ──────────────────────────────────────────────── */}
      <div className="app-viewport">
        {/* Top bar — 52px Compact Header on Mobile, Focused Workspace Header on Desktop */}
        <header className="app-topbar">
          {/* Left: Active Profile Switcher (Mobile) / Workspace Title (Desktop) */}
          <div className="topbar-left">
            {/* Desktop Workspace Title */}
            <div className="desktop-workspace-title">
              <span className="workspace-title-icon" aria-hidden="true">
                {showForm ? <Edit3 size={16} strokeWidth={1.75} /> : activeWorkspaceMeta?.icon}
              </span>
              <div style={{ minWidth: 0 }}>
                <h2 className="workspace-title-heading">
                  {showForm ? (activeProf ? `${t('header.edit')} — ${activeProf.name}` : t('profile.new')) : activeWorkspaceMeta?.label}
                </h2>
                {!showForm && activeWorkspaceMeta?.desc && (
                  <p className="workspace-title-desc">{activeWorkspaceMeta.desc}</p>
                )}
              </div>
            </div>

            {/* Mobile Active Profile Dropdown Trigger */}
            <button
              type="button"
              className="mobile-profile-pill"
              onClick={() => setShowMgr(true)}
              aria-label="Switch active profile"
            >
              <span className="mobile-profile-avatar">
                {activeProf ? activeProf.name.charAt(0).toUpperCase() : <User size={12} strokeWidth={2} />}
              </span>
              <span className="mobile-profile-name">
                {activeProf ? activeProf.name : t('header.profiles')}
              </span>
              <ChevronDown size={12} strokeWidth={2} className="mobile-profile-chevron" />
            </button>
          </div>

          {/* Right: Contextual Actions */}
          <div className="topbar-right">
            {/* Desktop: Single primary action (Edit / Chart) + verification alert if needed */}
            <div className="desktop-header-actions">
              {activeProf?.locationNeedsVerification && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowMgr(true)}
                  style={{ color: 'var(--danger-fg)', borderColor: 'var(--semantic-challenging-border)', fontSize: '0.78rem' }}
                >
                  <AlertTriangle size={13} strokeWidth={2} />
                  <span>Check location</span>
                </button>
              )}

              {chart && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowForm(f => !f)}
                >
                  {showForm ? (
                    <>
                      <BarChart2 size={14} strokeWidth={1.75} />
                      <span>{t('header.chart')}</span>
                    </>
                  ) : (
                    <>
                      <Edit3 size={14} strokeWidth={1.75} />
                      <span>{t('header.edit')}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Mobile: LanguageToggle + ThemeToggle + Edit Icon Button */}
            <div className="mobile-header-actions">
              <LanguageToggle compact />
              <ThemeToggle isDark={isDark} onToggle={() => setIsDark(d => !d)} compact />
              {chart && (
                <button
                  type="button"
                  className="mobile-edit-btn"
                  onClick={() => setShowForm(f => !f)}
                  aria-label={showForm ? t('header.chart') : t('header.edit')}
                  title={showForm ? t('header.chart') : t('header.edit')}
                >
                  {showForm ? <BarChart2 size={16} strokeWidth={1.75} /> : <Edit3 size={16} strokeWidth={1.75} />}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Canvas Area */}
        <main id="main-content" className="app-main-canvas" tabIndex={-1}>
          {/* Save prompt if pending profile */}
          {showSave && pendingBirth.current && (
            <SavePrompt
              birth={pendingBirth.current}
              onSave={handleSavePrompt}
              onDismiss={() => setShowSave(false)}
            />
          )}

          {/* Birth Details Form Mode */}
          {showForm && (
            <div className="birth-form-shell">
              {error && (
                <div role="alert" className="alert-banner alert-banner--danger" style={{ marginBottom: '16px' }}>
                  <div className="alert-banner__body">
                    <AlertTriangle size={15} className="alert-banner__icon" />
                    <span>{error}</span>
                  </div>
                </div>
              )}
              {profiles.length === 0 && !showSave && (
                <div className="tip-banner">
                  {t('form.tip')}
                </div>
              )}
              <BirthForm
                key={activeProf?.id ?? 'new-birth-form'}
                initialData={activeProf?.birth}
                submitLabel={activeProf ? t('profile.update') : undefined}
                onCalculate={(birth) => {
                  if (activeProf) {
                    handleEdit(activeProf.id, activeProf.name, birth);
                    setShowForm(false);
                  } else {
                    handleCalculate(birth);
                  }
                }}
                isLoading={isLoading}
              />
            </div>
          )}

          {/* Active Chart Presentation Mode — 5 Core Workspaces */}
          {chart && !showForm && (
            <>
              {isLoading ? (
                <div className="chart-skeleton" role="status" aria-busy="true" aria-label={t('form.calculating')}>
                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: '1 1 240px' }}>
                        <div className="skeleton skeleton-line--lg" style={{ width: '48%' }} />
                        <div className="skeleton skeleton-line--sm" style={{ width: '64%' }} />
                      </div>
                      <div className="skeleton skeleton-line--sm" style={{ width: '180px' }} />
                    </div>
                    <div className="chart-skeleton__pillars">
                      {[0, 1, 2, 3].map(i => (
                        <div key={i} className="pillar-cell" style={{ gap: '8px' }}>
                          <div className="skeleton skeleton-line--sm" style={{ width: '55%' }} />
                          <div className="skeleton skeleton-line--lg" style={{ width: '75%' }} />
                          <div className="skeleton skeleton-line--sm" style={{ width: '65%' }} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="grid-desktop-2">
                    {[0, 1].map(i => (
                      <div key={i} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div className="skeleton skeleton-line--lg" style={{ width: '42%' }} />
                        <div className="skeleton skeleton-line" style={{ width: '92%' }} />
                        <div className="skeleton skeleton-line" style={{ width: '84%' }} />
                        <div className="skeleton skeleton-line" style={{ width: '68%' }} />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="fade-in">
                  {/* 1. OVERVIEW WORKSPACE */}
                  {workspace === 'overview' && (
                    <Overview
                      chart={chart}
                      profile={activeProf}
                      onNavigate={navigateTo}
                      onEditProfile={() => setShowForm(true)}
                    />
                  )}

                  {/* 2. KUNDALI WORKSPACE */}
                  {workspace === 'kundali' && (
                    <div className="workspace-container">
                      <div className="workspace-subtab-bar" role="tablist">
                        {kundaliSubTabs.map((item) => {
                          const isActive = kundaliTab === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              className={`workspace-subtab-btn ${isActive ? 'active' : ''}`}
                              onClick={() => setKundaliTab(item.id)}
                            >
                              <span aria-hidden="true">{item.icon}</span>
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="workspace-content">
                        {kundaliTab === 'chart' && (
                          <KundaliCharts
                            chart={chart}
                            onNavigateToPlanet={(p) => {
                              setSelectedPlanetForEffects(p as PlanetName);
                              setWorkspace('planets');
                              setPlanetsTab('effects');
                            }}
                          />
                        )}
                        {kundaliTab === 'houses' && <HouseGrid chart={chart} />}
                        {kundaliTab === 'planets' && (
                          <PlanetTable
                            chart={chart}
                            onSelectPlanet={(p) => {
                              if (p !== 'Ascendant') {
                                setSelectedPlanetForEffects(p as PlanetName);
                                setWorkspace('planets');
                                setPlanetsTab('effects');
                              } else {
                                setKundaliTab('chart');
                              }
                            }}
                          />
                        )}
                        {kundaliTab === 'varga' && <DivisionalCharts chart={chart} />}
                      </div>
                    </div>
                  )}

                  {/* 3. PLANETS WORKSPACE */}
                  {workspace === 'planets' && (
                    <div className="workspace-container">
                      <div className="workspace-subtab-bar" role="tablist">
                        {planetsSubTabs.map((item) => {
                          const isActive = planetsTab === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              className={`workspace-subtab-btn ${isActive ? 'active' : ''}`}
                              onClick={() => setPlanetsTab(item.id)}
                            >
                              <span aria-hidden="true">{item.icon}</span>
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="workspace-content">
                        {planetsTab === 'effects' && (
                          <PlanetEffects chart={chart} initialPlanet={selectedPlanetForEffects} />
                        )}
                        {planetsTab === 'drishti' && <AspectMatrix chart={chart} />}
                      </div>
                    </div>
                  )}

                  {/* 4. TIMING WORKSPACE */}
                  {workspace === 'timing' && (
                    <div className="workspace-container">
                      <div className="workspace-subtab-bar" role="tablist">
                        {timingSubTabs.map((item) => {
                          const isActive = timingTab === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              className={`workspace-subtab-btn ${isActive ? 'active' : ''}`}
                              onClick={() => setTimingTab(item.id)}
                            >
                              <span aria-hidden="true">{item.icon}</span>
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="workspace-content">
                        {timingTab === 'sky'      && <CurrentSky chart={chart} />}
                        {timingTab === 'dasha'    && <DashaTimeline chart={chart} />}
                        {timingTab === 'panchang' && <Panchang chart={chart} />}
                      </div>
                    </div>
                  )}

                  {/* 5. YOGAS WORKSPACE */}
                  {workspace === 'yogas' && (
                    <div className="workspace-container">
                      <div className="workspace-subtab-bar" role="tablist">
                        {yogasSubTabs.map((item) => {
                          const isActive = yogasTab === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              className={`workspace-subtab-btn ${isActive ? 'active' : ''}`}
                              onClick={() => setYogasTab(item.id)}
                            >
                              <span aria-hidden="true">{item.icon}</span>
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="workspace-content">
                        {yogasTab === 'yogas'    && <YogaList chart={chart} />}
                        {yogasTab === 'doshas'   && <DoshaPanel chart={chart} />}
                        {yogasTab === 'remedies' && <RemediesTab chart={chart} />}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Empty state — no chart, no form */}
          {!chart && !showForm && (
            <div className="empty-state-card fade-in">
              <div className="empty-icon-tile empty-icon-tile--accent">
                <Orbit size={24} strokeWidth={1.6} />
              </div>
              <h3>{t('common.emptyTitle')}</h3>
              <p>{t('common.emptyDesc')}</p>
              <button type="button" className="btn btn-primary" style={{ marginTop: '18px' }} onClick={() => setShowForm(true)}>
                {t('profile.new')}
              </button>
            </div>
          )}
        </main>
      </div>

      {/* ─── 62PX MOBILE STICKY BOTTOM NAV (5 Core Workspaces) ───────────── */}
      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        {workspacesConfig.map((ws) => {
          const isActive = workspace === ws.id && !showForm;
          return (
            <button
              key={ws.id}
              type="button"
              className={`mobile-nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => {
                setWorkspace(ws.id);
                setShowForm(false);
              }}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="mobile-nav-icon">{ws.icon}</span>
              <span className="mobile-nav-label">{ws.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

// ─── Root App Component ────────────────────────────────────────────────────────

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
