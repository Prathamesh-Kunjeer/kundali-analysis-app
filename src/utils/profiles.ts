// ============================================================
//  PROFILE STORAGE UTILITY
//  Centralizes all localStorage access for profiles.
//  No UI imports — pure data utility.
// ============================================================

import type { BirthData } from '../core/models';
import { auditAndRemediateProfile } from './locationValidator';

export interface Profile {
  id: string;
  name: string;           // display name for the profile card
  birth: BirthData;
  createdAt: string;      // ISO timestamp
  updatedAt: string;
  locationNeedsVerification?: boolean;
}

const KEY_PROFILES   = 'jv_profiles';
const KEY_LAST_ID    = 'jv_last_profile';

function now() { return new Date().toISOString(); }
function uid() { return Math.random().toString(36).slice(2, 10); }

function isValidStoredProfile(entry: unknown): entry is Profile {
  if (!entry || typeof entry !== 'object') return false;
  const p = entry as Record<string, unknown>;
  if (typeof p.id !== 'string' || !p.id.trim()) return false;
  if (typeof p.name !== 'string') return false;
  if (!p.birth || typeof p.birth !== 'object') return false;
  const b = p.birth as Record<string, unknown>;
  return (
    typeof b.dob === 'string' &&
    typeof b.tob === 'string' &&
    typeof b.latitude === 'number' && Number.isFinite(b.latitude) &&
    typeof b.longitude === 'number' && Number.isFinite(b.longitude) &&
    typeof b.timezone === 'number' && Number.isFinite(b.timezone)
  );
}

export function loadProfiles(): Profile[] {
  try {
    const raw = localStorage.getItem(KEY_PROFILES);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const validProfiles = parsed.filter(isValidStoredProfile);
    let changed = validProfiles.length !== parsed.length;

    // Audit and remediate any stored location mismatches from older app sessions
    const audited = validProfiles.map(p => {
      const res = auditAndRemediateProfile(p);
      if (res.wasRemediated) changed = true;
      return res.profile;
    });

    if (changed) {
      saveProfiles(audited);
    }
    return audited;
  } catch { return []; }
}

export function saveProfiles(profiles: Profile[]): void {
  try {
    localStorage.setItem(KEY_PROFILES, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota or restricted-context errors
  }
}

export function createProfile(name: string, birth: BirthData): Profile {
  const initial: Profile = { id: uid(), name, birth, createdAt: now(), updatedAt: now() };
  const audited = auditAndRemediateProfile(initial).profile;
  const all = loadProfiles();
  all.unshift(audited);
  saveProfiles(all);
  return audited;
}

export function updateProfile(id: string, name: string, birth: BirthData): Profile | null {
  const all = loadProfiles();
  const idx = all.findIndex(p => p.id === id);
  if (idx === -1) return null;
  const updated: Profile = { ...all[idx], name, birth, updatedAt: now() };
  const audited = auditAndRemediateProfile(updated).profile;
  all[idx] = audited;
  saveProfiles(all);
  return audited;
}

export function deleteProfile(id: string): void {
  const all = loadProfiles().filter(p => p.id !== id);
  saveProfiles(all);
  if (getLastProfileId() === id) clearLastProfileId();
}

export function getLastProfileId(): string | null {
  try {
    return localStorage.getItem(KEY_LAST_ID);
  } catch {
    return null;
  }
}

export function setLastProfileId(id: string): void {
  try {
    localStorage.setItem(KEY_LAST_ID, id);
  } catch {
    // Ignore storage quota or restricted-context errors
  }
}

export function clearLastProfileId(): void {
  try {
    localStorage.removeItem(KEY_LAST_ID);
  } catch {
    // Ignore restricted-context errors
  }
}
