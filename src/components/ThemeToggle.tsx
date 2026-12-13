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
      type="button"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={onToggle}
      className={`theme-toggle ${compact ? 'theme-toggle--compact' : ''}`}
    >
      <span className="theme-toggle__track">
        <span className="theme-toggle__thumb">
          {isDark ? <Moon size={10} strokeWidth={2.2} /> : <Sun size={10} strokeWidth={2.2} />}
        </span>
      </span>
      {!compact && <span className="theme-toggle__label">{isDark ? 'Dark' : 'Light'}</span>}
    </button>
  );
}
