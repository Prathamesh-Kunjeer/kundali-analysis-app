import React from 'react';

export interface GlyphProps {
  size?: number | string;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
}

export interface PlanetGlyphProps extends GlyphProps {
  planet: string;
}

export interface ZodiacGlyphProps extends GlyphProps {
  sign: string;
}

/**
 * High-precision, theme-aware vector SVG glyphs for Vedic Grahas.
 * Rendered at uniform 1.75px stroke width for editorial elegance.
 */
export function PlanetGlyph({
  planet,
  size = 18,
  color = 'currentColor',
  className = '',
  style,
  title,
}: PlanetGlyphProps) {
  const norm = planet.toLowerCase();

  const renderPath = () => {
    switch (norm) {
      case 'sun':
        // Circle with center dot
        return (
          <>
            <circle cx="12" cy="12" r="7.5" stroke={color} strokeWidth="1.75" fill="none" />
            <circle cx="12" cy="12" r="1.75" fill={color} />
          </>
        );

      case 'moon':
        // Crescent moon
        return (
          <path
            d="M13 4.5a8 8 0 1 0 6.5 12.5 6.5 6.5 0 0 1-6.5-12.5z"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'mars':
        // Circle with upper-right arrow
        return (
          <>
            <circle cx="10" cy="14" r="5" stroke={color} strokeWidth="1.75" fill="none" />
            <path
              d="M13.5 10.5L19 5m0 0h-4m4 0v4"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );

      case 'mercury':
        // Crescent horns on circle with bottom cross
        return (
          <>
            <path
              d="M8.5 4.5a3.5 3.5 0 0 0 7 0"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="12" cy="11.5" r="4" stroke={color} strokeWidth="1.75" fill="none" />
            <path
              d="M12 15.5v5m-2.5-2.5h5"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );

      case 'jupiter':
        // Classical Jupiter numeral-4 glyph with cross
        return (
          <path
            d="M7 6v6a3 3 0 0 0 3 3h8M14.5 7.5v12.5m-3.5-4h7"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'venus':
        // Circle with bottom cross
        return (
          <>
            <circle cx="12" cy="9" r="5" stroke={color} strokeWidth="1.75" fill="none" />
            <path
              d="M12 14v6.5m-3-3h6"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );

      case 'saturn':
        // Cross with sickled h-curve
        return (
          <path
            d="M6.5 4.5v7m-2.5-3.5h5M6.5 10.5c1.8-2.2 4.5-2 6 0s-.5 4.5-3 5.5v1c0 1.5 1 2 2.5 2h1.5"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'rahu':
        // North Node (Dragon's Head)
        return (
          <>
            <circle cx="7" cy="15.5" r="2.25" stroke={color} strokeWidth="1.75" fill="none" />
            <circle cx="17" cy="15.5" r="2.25" stroke={color} strokeWidth="1.75" fill="none" />
            <path
              d="M9 14.5c1-4.2 2-7.5 3-7.5s2 3.3 3 7.5"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'ketu':
        // South Node (Dragon's Tail)
        return (
          <>
            <circle cx="7" cy="8.5" r="2.25" stroke={color} strokeWidth="1.75" fill="none" />
            <circle cx="17" cy="8.5" r="2.25" stroke={color} strokeWidth="1.75" fill="none" />
            <path
              d="M9 9.5c1 4.2 2 7.5 3 7.5s2-3.3 3-7.5"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'ascendant':
      case 'lagna':
      case 'as':
        // Rising Ascendant horizon & asc arrow
        return (
          <>
            <path
              d="M4 18h16M12 6v8m-3.5-4.5L12 6l3.5 3.5"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      default:
        return (
          <circle cx="12" cy="12" r="6" stroke={color} strokeWidth="1.75" fill="none" />
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`astrological-glyph planet-glyph ${className}`}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }}
      aria-label={title || planet}
      role="img"
    >
      {title && <title>{title}</title>}
      {renderPath()}
    </svg>
  );
}

/**
 * High-precision, theme-aware vector SVG glyphs for the 12 Zodiac Signs.
 */
export function ZodiacGlyph({
  sign,
  size = 18,
  color = 'currentColor',
  className = '',
  style,
  title,
}: ZodiacGlyphProps) {
  const norm = sign.toLowerCase();

  const renderPath = () => {
    switch (norm) {
      case 'aries':
        return (
          <path
            d="M12 20V8m0 0a4.5 4.5 0 1 0-7-3.7M12 8a4.5 4.5 0 1 1 7-3.7"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'taurus':
        return (
          <>
            <circle cx="12" cy="14" r="5.5" stroke={color} strokeWidth="1.75" fill="none" />
            <path
              d="M6 5.5a6 6 0 0 0 12 0"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'gemini':
        return (
          <path
            d="M5 4.5c4 2 10 2 14 0M5 19.5c4-2 10-2 14 0M9 6v12M15 6v12"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'cancer':
        return (
          <>
            <circle cx="8" cy="10" r="3" stroke={color} strokeWidth="1.75" fill="none" />
            <path
              d="M11 10c1-3 5-4 8-1"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="16" cy="14" r="3" stroke={color} strokeWidth="1.75" fill="none" />
            <path
              d="M13 14c-1 3-5 4-8 1"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'leo':
        return (
          <>
            <circle cx="7" cy="14" r="3" stroke={color} strokeWidth="1.75" fill="none" />
            <path
              d="M9.5 12.5C11 8 15 6 17 8.5s0 6-2 8.5c1 1.5 3 2.5 5 1.5"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'virgo':
        return (
          <path
            d="M5 6v10c0 2 1.5 3 3 1.5V6m0 10c0 2 1.5 3 3 1.5V6m0 10c0 2 2 3 3.5 1.5l3.5 4.5m-1.5-6c1-2 2-2 3 0"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'libra':
        return (
          <path
            d="M4 19h16M4 15h4.5a3.5 3.5 0 1 1 7 0H20"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'scorpio':
        return (
          <path
            d="M5 6v10c0 2 1.5 3 3 1.5V6m0 10c0 2 1.5 3 3 1.5V6m0 10c0 2 2 3 3.5 1.5l3.5 2.5m0 0v-3.5m0 3.5h-3.5"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'sagittarius':
        return (
          <path
            d="M6 18L18 6m0 0h-5.5m5.5 0v5.5M8.5 15.5l5-5"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'capricorn':
        return (
          <>
            <path
              d="M6 6v9c0 2 1.5 3 3 1.5V6m0 9c1 3 4 3 5 1s.5-4 2.5-3.5 2.5 2.5 1.5 4-3 1.5-4 0"
              stroke={color}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'aquarius':
        return (
          <path
            d="M4 9l3-2 3 2 3-2 3 2 4-2M4 15l3-2 3 2 3-2 3 2 4-2"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'pisces':
        return (
          <path
            d="M6 4.5c4 4 4 11 0 15M18 4.5c-4 4-4 11 0 15M4 12h16"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      default:
        return (
          <circle cx="12" cy="12" r="6" stroke={color} strokeWidth="1.75" fill="none" />
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`astrological-glyph zodiac-glyph ${className}`}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }}
      aria-label={title || sign}
      role="img"
    >
      {title && <title>{title}</title>}
      {renderPath()}
    </svg>
  );
}
