import React from 'react';
import { Moon, Sun } from 'lucide-react';

interface Props {
  isDark: boolean;
  onToggle: () => void;
  compact?: boolean;
}

export default function ThemeToggle({ isDark, onToggle, compact = false }: Props) {
  return (
    <button
      id="theme-toggle"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={onToggle}
      className={`theme-toggle ${compact ? 'theme-toggle--compact' : ''}`}
      style={compact ? { padding: '2px' } : undefined}
    >
      <span className="theme-toggle__track">
        <span
          className="theme-toggle__thumb"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isDark ? 'var(--brand-300)' : '#B5840F',
          }}
        >
          {isDark ? <Moon size={11} strokeWidth={2} /> : <Sun size={11} strokeWidth={2} />}
        </span>
      </span>
      {!compact && <span className="theme-toggle__label">{isDark ? 'Dark' : 'Light'}</span>}
    </button>
  );
}
