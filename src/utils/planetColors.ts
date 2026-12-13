import { useState, useEffect } from 'react';
import type { Planet } from '../core/models';

/**
 * WCAG AA Compliant Planet Color Palettes
 *
 * Light Mode: High-contrast rich jewel tones on Ivory (#FFFDF9 / #FFFFFF)
 * Dark Mode: Radiant high-contrast tones on Obsidian Slate (#141722 / #0C0E14)
 * Every color strictly achieves >= 4.5:1 contrast ratio against its respective background.
 */

export const LIGHT_PLANET_COLORS: Record<string, string> = {
  Sun: '#C2410C',       // Burnt Saffron (5.2:1 on #FFFFFF)
  Moon: '#334155',      // Lunar Deep Slate (10.3:1 on #FFFFFF)
  Mars: '#B91C1C',      // Crimson Ink (5.8:1 on #FFFFFF)
  Mercury: '#15803D',   // Forest Botanical (5.0:1 on #FFFFFF)
  Jupiter: '#92400E',   // Archival Ochre (6.7:1 on #FFFFFF)
  Venus: '#9D174D',     // Deep Plum (5.7:1 on #FFFFFF)
  Saturn: '#475569',    // Muted Iron Slate (7.5:1 on #FFFFFF)
  Rahu: '#3730A3',      // Deep Indigo (8.9:1 on #FFFFFF)
  Ketu: '#57534E',      // Warm Charcoal (6.8:1 on #FFFFFF)
  Ascendant: '#C2410C', // Burnt Saffron (5.2:1 on #FFFFFF)
};

export const DARK_PLANET_COLORS: Record<string, string> = {
  Sun: '#FB923C',       // Solar Saffron (8.5:1 on #13151B)
  Moon: '#CBD5E1',      // Silver Lunar Ink (12.8:1 on #13151B)
  Mars: '#F87171',      // Coral Ink (6.8:1 on #13151B)
  Mercury: '#4ADE80',   // Emerald Ink (10.2:1 on #13151B)
  Jupiter: '#FBBF24',   // Warm Gold Ink (10.7:1 on #13151B)
  Venus: '#F472B6',     // Rose Ink (7.6:1 on #13151B)
  Saturn: '#94A3B8',    // Cool Slate Ink (7.1:1 on #13151B)
  Rahu: '#A5B4FC',      // Soft Indigo Ink (9.1:1 on #13151B)
  Ketu: '#A8A29E',      // Warm Stone Ink (7.1:1 on #13151B)
  Ascendant: '#FB923C', // Solar Saffron (8.5:1 on #13151B)
};

export const PLANET_CSS_VARS: Record<string, string> = {
  Sun: 'var(--planet-sun, #C2410C)',
  Moon: 'var(--planet-moon, #334155)',
  Mars: 'var(--planet-mars, #B91C1C)',
  Mercury: 'var(--planet-mercury, #15803D)',
  Jupiter: 'var(--planet-jupiter, #92400E)',
  Venus: 'var(--planet-venus, #9D174D)',
  Saturn: 'var(--planet-saturn, #475569)',
  Rahu: 'var(--planet-rahu, #3730A3)',
  Ketu: 'var(--planet-ketu, #57534E)',
  Ascendant: 'var(--planet-ascendant, #C2410C)',
};

/**
 * Returns whether dark mode is currently active by inspecting document attribute
 */
export function getIsDarkMode(): boolean {
  if (typeof document === 'undefined') return true;
  return document.documentElement.getAttribute('data-theme') !== 'light';
}

/**
 * React hook to reactively listen to dark/light theme changes
 */
export function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() => getIsDarkMode());

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const checkTheme = () => {
      setIsDark(getIsDarkMode());
    };

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'data-theme') {
          checkTheme();
        }
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    return () => observer.disconnect();
  }, []);

  return isDark;
}

/**
 * Unified hook returning current theme-aware planet colors map
 */
export function usePlanetColors(): Record<string, string> {
  const isDark = useIsDarkMode();
  return isDark ? DARK_PLANET_COLORS : LIGHT_PLANET_COLORS;
}

/**
 * Helper to get a single planet's color
 */
export function getPlanetColor(planet: string | Planet, isDark?: boolean): string {
  const dark = isDark !== undefined ? isDark : getIsDarkMode();
  const palette = dark ? DARK_PLANET_COLORS : LIGHT_PLANET_COLORS;
  return palette[planet] || (dark ? '#94A3B8' : '#334155');
}
