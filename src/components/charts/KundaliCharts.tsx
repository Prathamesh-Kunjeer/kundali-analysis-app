import React, { useState, useEffect } from 'react';
import type { KundaliChart, Planet } from '../../core/models';
import type { PlanetName } from '../../core/planetDeepDive';
import { PLANET_LABELS } from '../../core/constants';
import { useLanguage } from '../../context/LanguageContext';
import { usePlanetColors } from '../../utils/planetColors';
import {
  Compass,
  Moon,
  Sun,
  AlertTriangle,
  Award,
  Search,
  X,
  Orbit,
  Flame,
  Landmark,
} from 'lucide-react';
import { PlanetGlyph } from '../common/AstrologicalGlyphs';

interface Props {
  chart: KundaliChart;
  onNavigateToPlanet?: (p: PlanetName) => void;
}

/* Canonical glyphs fallback */
const GLYPHS: Record<string, string> = {
  Sun:'☉', Moon:'☽', Mars:'♂', Mercury:'☿', Jupiter:'♃',
  Venus:'♀', Saturn:'♄', Rahu:'☊', Ketu:'☋', Ascendant:'⬆',
};


/* ─── Geometry ───────────────────────────────────────────────────────────── */
const S = 500, S2 = 250, S4 = 125, S34 = 375;
const TOTAL = 536, PAD = 18;

/* North Indian Kundali — standard anticlockwise sequence.
 * H1=top, anticlockwise: H2=NW, H3=W-upper, H4=left, H5=W-lower,
 * H6=SW, H7=bottom, H8=SE, H9=E-lower, H10=right, H11=E-upper, H12=NE.
 * rx, ry are placed at inner vertices with >17.5px clearance away from diagonal lines.
 */
export const HOUSES = [
  // 1: Top-center diamond (Lagna)
  { n:1,  pts:`${S2},0 ${S4},${S4} ${S2},${S2} ${S34},${S4}`,      tx:S2,  ty:118, rx:S2,  ry:224, big:true  },
  // 2: Top-left triangle
  { n:2,  pts:`0,0 ${S2},0 ${S4},${S4}`,                           tx:125, ty:52,  rx:125, ry:100, big:false },
  // 3: Upper-left triangle
  { n:3,  pts:`0,0 0,${S2} ${S4},${S4}`,                           tx:52,  ty:125, rx:100, ry:125, big:false },
  // 4: Middle-left diamond (Counter-clockwise House 4 - Sukha Bhava)
  { n:4,  pts:`0,${S2} ${S4},${S34} ${S2},${S2} ${S4},${S4}`,     tx:125, ty:S2,  rx:224, ry:S2,  big:true  },
  // 5: Lower-left triangle
  { n:5,  pts:`0,${S} 0,${S2} ${S4},${S34}`,                       tx:52,  ty:375, rx:100, ry:375, big:false },
  // 6: Bottom-left triangle
  { n:6,  pts:`${S2},${S} 0,${S} ${S4},${S34}`,                    tx:125, ty:448, rx:125, ry:400, big:false },
  // 7: Bottom-center diamond (Jaya/Kalatra Bhava)
  { n:7,  pts:`${S2},${S} ${S34},${S34} ${S2},${S2} ${S4},${S34}`,tx:S2,  ty:382, rx:S2,  ry:276, big:true  },
  // 8: Bottom-right triangle
  { n:8,  pts:`${S},${S} ${S2},${S} ${S34},${S34}`,                tx:375, ty:448, rx:375, ry:400, big:false },
  // 9: Lower-right triangle
  { n:9,  pts:`${S},${S2} ${S},${S} ${S34},${S34}`,                tx:448, ty:375, rx:400, ry:375, big:false },
  // 10: Middle-right diamond (Counter-clockwise House 10 - Karma Bhava)
  { n:10, pts:`${S},${S2} ${S34},${S4} ${S2},${S2} ${S34},${S34}`,tx:375, ty:S2,  rx:276, ry:S2,  big:true  },
  // 11: Upper-right triangle
  { n:11, pts:`${S},0 ${S},${S2} ${S34},${S4}`,                    tx:448, ty:125, rx:400, ry:125, big:false },
  // 12: Top-right triangle
  { n:12, pts:`${S2},0 ${S},0 ${S34},${S4}`,                       tx:375, ty:52,  rx:375, ry:100, big:false },
];

const LINES = [
  [[0,0],[S4,S4]], [[S2,0],[S4,S4]], [[0,S2],[S4,S4]], [[S2,S2],[S4,S4]],
  [[S,0],[S34,S4]], [[S2,0],[S34,S4]], [[S,S2],[S34,S4]], [[S2,S2],[S34,S4]],
  [[S,S],[S34,S34]], [[S2,S],[S34,S34]], [[S,S2],[S34,S34]], [[S2,S2],[S34,S34]],
  [[0,S],[S4,S34]], [[S2,S],[S4,S34]], [[0,S2],[S4,S34]], [[S2,S2],[S4,S34]],
];

/* ─── Editorial Archival Double-Line Frame ───────────────────────────────── */
function EditorialDoubleFrame({ size }: { size: number }) {
  return (
    <g>
      <rect
        x={1}
        y={1}
        width={size - 2}
        height={size - 2}
        rx={3}
        fill="var(--chart-frame-bg, #FFFFFF)"
        stroke="var(--chart-frame-outer, #27272A)"
        strokeWidth={1.25}
      />
      <rect
        x={7}
        y={7}
        width={size - 14}
        height={size - 14}
        rx={1.5}
        fill="none"
        stroke="var(--chart-frame-inner, #D4D0C8)"
        strokeWidth={0.75}
      />
    </g>
  );
}

/* ─── Standard Vedic 2-letter abbreviations ─────────────────────────────── */
const VEDIC_ABBR: Record<string, string> = {
  Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me',
  Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra',
  Ketu: 'Ke', Ascendant: 'As',
};

/* ─── Density-Aware Interactive Planet Renderer ─────────────────────────── */
interface PlanetItemData {
  p: string;
  label: string;
  indicators: string;
  col: string;
}

function getPlanetData(p: string, chart: KundaliChart, palette?: Record<string, string>): PlanetItemData {
  const pos = chart.planets[p as keyof typeof chart.planets];
  const deg = pos?.degreeInSign ?? 0;
  const degD = Math.floor(deg);
  const degStr = String(degD).padStart(2, '0') + '°';
  const abbr = VEDIC_ABBR[p] ?? p.substring(0, 2);

  let indicators = '';
  if (pos?.isRetrograde) indicators += 'R';
  if (pos?.dignity === 'Exalted') indicators += '↑';
  else if (pos?.dignity === 'Debilitated') indicators += '↓';
  if (pos?.isCombust) indicators += '*';

  return {
    p,
    label: `${abbr} ${degStr}`,
    indicators,
    col: (palette && palette[p]) ? palette[p] : 'var(--chart-frame-outer, #2C241E)',
  };
}

function PlanetPill({
  item,
  x,
  y,
  fontSize,
  isSelected,
  onSelect,
}: {
  item: PlanetItemData;
  x: number;
  y: number;
  fontSize: number;
  isSelected: boolean;
  onSelect: (p: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const pillW = item.indicators ? fontSize * 5.2 : fontSize * 4.6;
  const pillH = fontSize + 6;

  return (
    <g
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item.p);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        cursor: 'pointer',
        transform: hovered ? 'scale(1.08)' : 'scale(1)',
        transformOrigin: `${x}px ${y}px`,
        transition: 'transform 0.15s ease',
      }}
    >
      {/* Background Micro-Pill for Hover & Active Selection */}
      {(hovered || isSelected) && (
        <rect
          x={x - pillW / 2}
          y={y - pillH / 2}
          width={pillW}
          height={pillH}
          rx={pillH / 2}
          fill={item.col}
          opacity={isSelected ? 0.22 : 0.12}
          stroke={isSelected ? item.col : 'none'}
          strokeWidth={1}
        />
      )}

      {/* Tabular-nums formatted planet abbreviation + degree + superscript indicators */}
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontSize={fontSize}
        fontWeight={isSelected || hovered ? '800' : '700'}
        fill={item.col}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        <tspan>{item.label}</tspan>
        {item.indicators && (
          <tspan
            fontSize={fontSize * 0.74}
            fontWeight="800"
            dy="-2.5"
            fill={item.col}
          >
            {item.indicators}
          </tspan>
        )}
      </text>
    </g>
  );
}

function PlanetBlock({
  planetNames,
  chart,
  cx,
  cy,
  big,
  selectedPlanet,
  onSelectPlanet,
}: {
  planetNames: string[];
  chart: KundaliChart;
  cx: number;
  cy: number;
  big: boolean;
  selectedPlanet: string | null;
  onSelectPlanet: (p: string) => void;
}) {
  const PC = usePlanetColors();
  if (planetNames.length === 0) return null;

  const count = planetNames.length;
  const items = planetNames.map((p) => getPlanetData(p, chart, PC));

  // ─── TIER 1: 1–2 planets ──────────────────────────────────────────
  if (count <= 2) {
    const fontSize = big ? (count === 1 ? 11.5 : 10.5) : (count === 1 ? 10 : 9.2);
    const lineGap = big ? 16 : 14;
    const startY = cy - ((count - 1) * lineGap) / 2;

    return (
      <g>
        {items.map((item, idx) => {
          const y = startY + idx * lineGap;
          return (
            <PlanetPill
              key={item.p}
              item={item}
              x={cx}
              y={y}
              fontSize={fontSize}
              isSelected={selectedPlanet === item.p}
              onSelect={onSelectPlanet}
            />
          );
        })}
      </g>
    );
  }

  // ─── TIER 2: 3–4 planets (compact 2-column grid) ──────────────────
  if (count <= 4) {
    const fontSize = 8.8;
    const colOffset = 24;
    const rowGap = 14;
    const startY = cy - rowGap / 2;

    return (
      <g>
        {items.map((item, idx) => {
          let px = cx;
          let py = startY;

          if (count === 3) {
            if (idx === 0) { px = cx - colOffset; py = startY; }
            else if (idx === 1) { px = cx + colOffset; py = startY; }
            else { px = cx; py = startY + rowGap; }
          } else {
            const c = idx % 2;
            const r = Math.floor(idx / 2);
            px = c === 0 ? cx - colOffset : cx + colOffset;
            py = startY + r * rowGap;
          }

          return (
            <PlanetPill
              key={item.p}
              item={item}
              x={px}
              y={py}
              fontSize={fontSize}
              isSelected={selectedPlanet === item.p}
              onSelect={onSelectPlanet}
            />
          );
        })}
      </g>
    );
  }

  // ─── TIER 3: 5+ planets (dense scaled 2-column grid) ──────────────
  const fontSize = count <= 6 ? 7.6 : 6.8;
  const colOffset = 21;
  const rowGap = 11.5;
  const rows = Math.ceil(count / 2);
  const startY = cy - ((rows - 1) * rowGap) / 2;

  return (
    <g>
      {items.map((item, idx) => {
        const c = idx % 2;
        const r = Math.floor(idx / 2);
        const isLastOdd = (count % 2 === 1) && (idx === count - 1);
        const px = isLastOdd ? cx : (c === 0 ? cx - colOffset : cx + colOffset);
        const py = startY + r * rowGap;

        return (
          <PlanetPill
            key={item.p}
            item={item}
            x={px}
            y={py}
            fontSize={fontSize}
            isSelected={selectedPlanet === item.p}
            onSelect={onSelectPlanet}
          />
        );
      })}
    </g>
  );
}

export function NorthIndianChart({
  chart,
  selectedPlanet = null,
  onSelectPlanet = () => {},
}: Props & { selectedPlanet?: string | null; onSelectPlanet?: (p: string) => void }) {
  const [hoveredHouse, setHoveredHouse] = useState<number | null>(null);

  const getPlanets = (houseNum: number) =>
    Object.entries(chart.planets)
      .filter(([n, p]) => n !== 'Ascendant' && p.house === houseNum)
      .map(([n]) => n);

  return (
    <svg
      viewBox={`0 0 ${TOTAL} ${TOTAL}`}
      style={{ width:'100%', maxWidth:TOTAL, height:'auto', display:'block', margin:'0 auto' }}
      role="img"
      aria-label="North Indian Kundali Chart"
    >
      {/* Editorial Double-Line Frame & Warm Ivory Background */}
      <EditorialDoubleFrame size={TOTAL} />

      {/* House 1 (Lagna) subtle anchoring tint */}
      <polygon
        points={`${PAD + S2},${PAD} ${PAD + S4},${PAD + S4} ${PAD + S2},${PAD + S2} ${PAD + S34},${PAD + S4}`}
        fill="var(--chart-lagna-tint, #F6EFE2)"
      />

      {/* Classical North Indian diamond-and-triangle 1px structural lines */}
      {LINES.map(([[x1,y1],[x2,y2]], i) => (
        <line
          key={i}
          x1={PAD + x1}
          y1={PAD + y1}
          x2={PAD + x2}
          y2={PAD + y2}
          stroke="var(--chart-line, #52525B)"
          strokeWidth={1}
          strokeLinecap="round"
        />
      ))}
      <rect
        x={PAD}
        y={PAD}
        width={S}
        height={S}
        fill="none"
        stroke="var(--chart-line, #52525B)"
        strokeWidth={1}
      />

      {/* House 1 (Lagna) crisp ASC marker */}
      <g transform={`translate(${PAD + S2}, ${PAD + 18})`}>
        <rect
          x={-16}
          y={-7.5}
          width={32}
          height={15}
          rx={3}
          fill="var(--chart-pill-bg, #18181B)"
        />
        <text
          x={0}
          y={0}
          textAnchor="middle"
          dominantBaseline="central"
          fill="var(--chart-pill-text, #FAF9F5)"
          fontSize={8}
          fontWeight="700"
          letterSpacing="0.8px"
          fontFamily="var(--font-mono), monospace"
        >
          ASC
        </text>
      </g>

      {/* House labels + planets */}
      {HOUSES.map(h => {
        const houseData = chart.houses[h.n - 1];
        const sign      = houseData?.sign ?? '';
        const planets   = getPlanets(h.n);
        const tx = PAD + h.tx, ty = PAD + h.ty;
        const rx = PAD + h.rx, ry = PAD + h.ry;

        const rashiNum  = houseData?.signIndex !== undefined ? houseData.signIndex + 1 : h.n;

        return (
          <g
            key={`t${h.n}`}
            onMouseEnter={() => setHoveredHouse(h.n)}
            onMouseLeave={() => setHoveredHouse(null)}
          >
            {/* Crisp, legible Rashi number */}
            <text
              x={rx}
              y={ry}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--chart-rashi-text, #71717A)"
              fontSize="11.5"
              fontFamily="var(--font-mono), monospace"
              fontWeight="600"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {rashiNum}
            </text>

            {/* Density-Aware Planet Block */}
            <PlanetBlock
              planetNames={planets}
              chart={chart}
              cx={tx}
              cy={ty}
              big={h.big}
              selectedPlanet={selectedPlanet}
              onSelectPlanet={onSelectPlanet}
            />

            {/* Theme-Aware House Hover Tooltip */}
            {hoveredHouse === h.n && (
              <g pointerEvents="none">
                <rect
                  x={tx - 65}
                  y={ty - 58}
                  width={130}
                  height={48}
                  rx={4}
                  fill="var(--surface-raised, #FFFFFF)"
                  stroke="var(--border-strong, #C5C1B6)"
                  strokeWidth={1}
                  filter="drop-shadow(0 6px 14px rgba(0, 0, 0, 0.16))"
                />
                <text
                  x={tx}
                  y={ty - 44}
                  textAnchor="middle"
                  fill="var(--text-primary, #18181B)"
                  fontSize={8.5}
                  fontWeight="700"
                  fontFamily="var(--font-display), sans-serif"
                >
                  H{h.n} · {sign}
                </text>
                <text
                  x={tx}
                  y={ty - 30}
                  textAnchor="middle"
                  fill="var(--text-secondary, #3F3F46)"
                  fontSize={7.5}
                  fontFamily="var(--font-body), sans-serif"
                >
                  {planets.length ? planets.map(p => PLANET_LABELS[p as keyof typeof PLANET_LABELS]?.english).join(', ') : 'Empty'}
                </text>
                <text
                  x={tx}
                  y={ty - 18}
                  textAnchor="middle"
                  fill="var(--text-muted, #696973)"
                  fontSize={7}
                  fontFamily="var(--font-body), sans-serif"
                >
                  Lord: {houseData?.lord ?? '—'}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/* ─── South Indian Chart ──────────────────────────────────────────────────── */
function SouthIndianChart({
  chart,
  selectedPlanet,
  onSelectPlanet,
}: Props & { selectedPlanet: string | null; onSelectPlanet: (p: string) => void }) {
  const [hoveredSign, setHoveredSign] = useState<number | null>(null);
  const { houses, planets } = chart;
  const cellS = S / 4;

  const GRID = [
    { col:0,row:0,signIndex:11 },{ col:1,row:0,signIndex:0  },
    { col:2,row:0,signIndex:1  },{ col:3,row:0,signIndex:2  },
    { col:3,row:1,signIndex:3  },{ col:3,row:2,signIndex:4  },
    { col:3,row:3,signIndex:5  },{ col:2,row:3,signIndex:6  },
    { col:1,row:3,signIndex:7  },{ col:0,row:3,signIndex:8  },
    { col:0,row:2,signIndex:9  },{ col:0,row:1,signIndex:10 },
  ];

  const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo',
                 'Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  const lagnaIdx = houses[0].signIndex;

  const getPlanetsForSign = (si: number) =>
    Object.entries(planets)
      .filter(([n, p]) => n !== 'Ascendant' && p.signIndex === si)
      .map(([n]) => n);

  const houseForSign = (si: number) => houses.find(h => h.signIndex === si);

  return (
    <svg
      viewBox={`0 0 ${TOTAL} ${TOTAL}`}
      style={{ width:'100%', maxWidth:TOTAL, height:'auto', display:'block', margin:'0 auto' }}
      role="img"
      aria-label="South Indian Kundali Chart"
    >
      {/* Editorial Double-Line Frame */}
      <EditorialDoubleFrame size={TOTAL} />

      {/* Internal 1px Grid Lines */}
      {[1,2,3].map(i => (
        <g key={i}>
          <line
            x1={PAD + cellS * i}
            y1={PAD}
            x2={PAD + cellS * i}
            y2={PAD + S}
            stroke="var(--chart-line, #52525B)"
            strokeWidth={1}
          />
          <line
            x1={PAD}
            y1={PAD + cellS * i}
            x2={PAD + S}
            y2={PAD + cellS * i}
            stroke="var(--chart-line, #52525B)"
            strokeWidth={1}
          />
        </g>
      ))}
      <rect
        x={PAD}
        y={PAD}
        width={S}
        height={S}
        fill="none"
        stroke="var(--chart-line, #52525B)"
        strokeWidth={1}
      />

      {/* Center Box with Editorial Typography */}
      <rect
        x={PAD + cellS}
        y={PAD + cellS}
        width={cellS * 2}
        height={cellS * 2}
        fill="var(--chart-frame-bg, #FFFFFF)"
      />
      <rect
        x={PAD + cellS + 5}
        y={PAD + cellS + 5}
        width={cellS * 2 - 10}
        height={cellS * 2 - 10}
        fill="none"
        stroke="var(--chart-frame-inner, #D4D0C8)"
        strokeWidth={0.75}
      />
      <text
        x={PAD + S / 2}
        y={PAD + S / 2 - 7}
        textAnchor="middle"
        fill="var(--text-primary, #18181B)"
        fontSize={11.5}
        fontWeight="700"
        fontFamily="Cinzel, serif"
        letterSpacing="1.2px"
      >
        JYOTISHVEDA
      </text>
      <text
        x={PAD + S / 2}
        y={PAD + S / 2 + 11}
        textAnchor="middle"
        fill="var(--chart-rashi-text, #71717A)"
        fontSize={8}
        fontWeight="500"
        fontFamily="var(--font-body), sans-serif"
        letterSpacing="0.5px"
      >
        South Indian Chart
      </text>

      {/* 12 Cells */}
      {GRID.map(({ col, row, signIndex }) => {
        const cx = PAD + col * cellS, cy = PAD + row * cellS;
        const sign = SIGNS[signIndex];
        const houseData = houseForSign(signIndex);
        const ps = getPlanetsForSign(signIndex);
        const isLagna = signIndex === lagnaIdx;
        const isHov   = hoveredSign === signIndex;
        const mx = cx + cellS / 2;

        return (
          <g
            key={signIndex}
            onMouseEnter={() => setHoveredSign(signIndex)}
            onMouseLeave={() => setHoveredSign(null)}
          >
            {/* Cell Background: subtle #F6EFE2 tint on Lagna cell */}
            {isLagna && (
              <rect
                x={cx}
                y={cy}
                width={cellS}
                height={cellS}
                fill="var(--chart-lagna-tint, #F6EFE2)"
              />
            )}

            {/* Lagna ASC crisp marker */}
            {isLagna && (
              <g transform={`translate(${cx + 20}, ${cy + 14})`}>
                <rect
                  x={-13}
                  y={-7}
                  width={26}
                  height={14}
                  rx={3}
                  fill="var(--chart-pill-bg, #18181B)"
                />
                <text
                  x={0}
                  y={0}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--chart-pill-text, #FAF9F5)"
                  fontSize={7.2}
                  fontWeight="700"
                  letterSpacing="0.5px"
                  fontFamily="var(--font-mono), monospace"
                >
                  ASC
                </text>
              </g>
            )}

            {/* Rashi index number (crisp monospace at bottom left, zero emoji chrome) */}
            <text
              x={cx + 8}
              y={cy + cellS - 8}
              fill="var(--chart-rashi-text, #71717A)"
              fontSize={9.5}
              fontFamily="var(--font-mono), monospace"
              fontWeight="600"
              opacity={0.7}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {signIndex + 1}
            </text>

            {/* Sign Abbreviation & House number at top right */}
            <text
              x={cx + cellS - 8}
              y={cy + 14}
              textAnchor="end"
              fill="var(--text-primary, #18181B)"
              fontSize={9}
              fontWeight="600"
              fontFamily="var(--font-body), sans-serif"
            >
              {sign.substring(0, 3).toUpperCase()}
            </text>
            <text
              x={cx + cellS - 8}
              y={cy + 25}
              textAnchor="end"
              fill="var(--chart-rashi-text, #71717A)"
              fontSize={7.5}
              fontWeight="500"
              fontFamily="var(--font-mono), monospace"
            >
              H{houseData?.number ?? ''}
            </text>

            {/* Density-Aware Planet Block */}
            <PlanetBlock
              planetNames={ps}
              chart={chart}
              cx={mx}
              cy={cy + cellS / 2 + 7}
              big={false}
              selectedPlanet={selectedPlanet}
              onSelectPlanet={onSelectPlanet}
            />

            {/* Theme-Aware Hover Tooltip */}
            {isHov && (
              <g pointerEvents="none">
                <rect
                  x={mx - 60}
                  y={cy - 44}
                  width={120}
                  height={40}
                  rx={4}
                  fill="var(--surface-raised, #FFFFFF)"
                  stroke="var(--border-strong, #C5C1B6)"
                  strokeWidth={1}
                  filter="drop-shadow(0 6px 14px rgba(0, 0, 0, 0.16))"
                />
                <text
                  x={mx}
                  y={cy - 31}
                  textAnchor="middle"
                  fill="var(--text-primary, #18181B)"
                  fontSize={8}
                  fontWeight="700"
                  fontFamily="var(--font-display), sans-serif"
                >
                  H{houseData?.number} · {sign}
                </text>
                <text
                  x={mx}
                  y={cy - 18}
                  textAnchor="middle"
                  fill="var(--text-secondary, #3F3F46)"
                  fontSize={7}
                  fontFamily="var(--font-body), sans-serif"
                >
                  {ps.length ? ps.map(p => PLANET_LABELS[p as keyof typeof PLANET_LABELS]?.english).join(', ') : 'Empty house'}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}


/* ─── Planet Guide (beginner-friendly legend) ─────────────────────────────── */
const PLANET_ORDER = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];

function PlanetGuide({ chart, selectedPlanet, onSelectPlanet }: {
  chart: KundaliChart;
  selectedPlanet: string | null;
  onSelectPlanet: (p: string) => void;
}) {
  const { language, t, formatPlanet, formatSign, formatDignity } = useLanguage();
  const PC = usePlanetColors();

  return (
    <div className="card">
      <div className="card-header" style={{ marginBottom: '12px', gap: '8px' }}>
        <span className="card-title">{language === 'mr' ? 'ग्रह मार्गदर्शिका' : 'Planet Guide'}</span>
        <span className="text-xs text-muted" style={{ whiteSpace: 'nowrap' }}>
          {language === 'mr' ? 'ग्रह निवडा' : 'Select planet'}
        </span>
      </div>

      <div className="planet-guide-strip">
        {PLANET_ORDER.map(p => {
          const meta = PLANET_LABELS[p as keyof typeof PLANET_LABELS];
          const pos  = chart.planets[p as keyof typeof chart.planets];
          if (!meta || !pos) return null;
          const isSelected = selectedPlanet === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onSelectPlanet(isSelected ? '' : p)}
              className={`planet-guide-cell ${isSelected ? 'is-selected' : ''}`}
            >
              <span style={{ fontSize: '1.05rem', lineHeight: 1, color: PC[p] }}>{GLYPHS[p]}</span>
              <span style={{ fontSize: '0.7rem', fontWeight: isSelected ? 700 : 600, color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                {formatPlanet(p)}
              </span>
              <span className="font-mono" style={{ fontSize: '0.64rem', color: 'var(--text-muted)' }}>
                {language === 'mr' ? `भा${pos.house}` : `H${pos.house}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected planet detail panel (desktop only; mobile uses slide-up bottom sheet) */}
      {selectedPlanet && (() => {
        const p    = selectedPlanet;
        const meta = PLANET_LABELS[p as keyof typeof PLANET_LABELS];
        const pos  = chart.planets[p as keyof typeof chart.planets];
        const analysis = chart.planetAnalysis?.[p as keyof typeof chart.planetAnalysis];
        if (!meta || !pos) return null;

        return (
          <div className="planet-guide-inline-detail" style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-hairline)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <PlanetGlyph planet={p} size={20} color={PC[p]} />
                <span style={{ fontWeight: 700, fontSize: '0.96rem', color: PC[p] }}>
                  {formatPlanet(p)}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  ({meta.english} / {meta.sanskrit})
                </span>
                {pos.isRetrograde && <span className="badge badge-violet" style={{ fontSize: '0.67rem' }}>℞ {t('common.retrograde')}</span>}
                {pos.isCombust && <span className="badge badge-crimson inline-flex items-center gap-1" style={{ fontSize: '0.67rem' }}><Flame size={10} /> {t('common.combust')}</span>}
              </div>
              <div className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                {formatSign(pos.sign)} · H{pos.house} · {pos.dmsString}
              </div>
            </div>

            <div className="kpi-strip kpi-strip--3">
              {[
                { label: t('common.nakshatra'), value: `${pos.nakshatra?.name ?? '—'} (P${pos.nakshatraPosition?.pada ?? '—'})` },
                { label: t('common.dignity'),   value: formatDignity(pos.dignity) },
                { label: t('common.strength'),  value: analysis?.strengthLevel ? `${analysis.strengthLevel} (${analysis.strengthScore})` : '—' },
              ].map(({ label, value }) => (
                <div key={label} className="kpi-cell" style={{ padding: '10px 12px' }}>
                  <div className="kpi-label">{label}</div>
                  <div className="kpi-value" style={{ fontSize: '0.84rem' }}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      <p className="text-xs text-muted mt-3" style={{ fontSize: '0.72rem' }}>
        {t('charts.legend')}
      </p>
    </div>
  );
}

/* ─── Mobile Slide-Up Bottom Sheet ────────────────────────────────────────── */
function MobilePlanetBottomSheet({
  planet,
  chart,
  onClose,
  onNavigateToPlanet,
}: {
  planet: string;
  chart: KundaliChart;
  onClose: () => void;
  onNavigateToPlanet?: (p: PlanetName) => void;
}) {
  const { language, t, formatPlanet, formatSign, formatDignity } = useLanguage();
  const PC = usePlanetColors();

  useEffect(() => {
    const orig = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = orig;
    };
  }, []);

  const p = planet;
  const meta = PLANET_LABELS[p as keyof typeof PLANET_LABELS];
  const pos  = chart.planets[p as keyof typeof chart.planets];
  const analysis = chart.planetAnalysis?.[p as keyof typeof chart.planetAnalysis];
  if (!meta || !pos) return null;

  return (
    <>
      <div className="planet-bottom-sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="planet-bottom-sheet" role="dialog" aria-modal="true" aria-labelledby="mobile-sheet-title">
        <div className="sheet-drag-handle" onClick={onClose} />
        <div className="sheet-header">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <PlanetGlyph planet={p} size={20} color={PC[p]} />
              <h3 id="mobile-sheet-title" style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: PC[p] }}>
                {formatPlanet(p)}
              </h3>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                ({meta.english} / {meta.sanskrit})
              </span>
              {pos.isRetrograde && <span className="badge badge-violet" style={{ fontSize: '0.67rem' }}>℞ Retro</span>}
              {pos.isCombust && <span className="badge badge-crimson inline-flex items-center gap-1" style={{ fontSize: '0.67rem' }}><Flame size={10} /> Combust</span>}
            </div>
            <div className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {formatSign(pos.sign)} · {t('common.house')} {pos.house} · {pos.dmsString}
            </div>
          </div>
          <button
            type="button"
            className="quiet-link-btn"
            style={{ padding: '6px' }}
            onClick={onClose}
            aria-label="Close inspector"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <div className="inspector-metrics-grid" style={{ marginBottom: '16px' }}>
          <div className="inspector-metric-cell">
            <div className="inspector-metric-label">{t('common.dignity')}</div>
            <div className="inspector-metric-val" style={{ color: 'var(--accent-fg)' }}>{formatDignity(pos.dignity)}</div>
          </div>
          <div className="inspector-metric-cell">
            <div className="inspector-metric-label">{t('common.strength')}</div>
            <div className="inspector-metric-val">
              {analysis?.strengthLevel || '—'} ({analysis?.strengthScore ?? '—'}/100)
            </div>
          </div>
          <div className="inspector-metric-cell">
            <div className="inspector-metric-label">{t('common.nakshatra')}</div>
            <div className="inspector-metric-val">
              {pos.nakshatra?.name} (P{pos.nakshatraPosition?.pada})
            </div>
          </div>
          <div className="inspector-metric-cell">
            <div className="inspector-metric-label">{language === 'mr' ? 'गती / अवस्था' : 'Motion'}</div>
            <div className="inspector-metric-val">
              {pos.isRetrograde ? '℞ Retrograde' : 'Direct'}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary sheet-explore-btn"
          onClick={() => {
            onClose();
            if (onNavigateToPlanet) {
              onNavigateToPlanet(p as PlanetName);
            }
          }}
        >
          <span>{language === 'mr' ? 'संपूर्ण ग्रह संतुलन व फलादेश पहा →' : 'Explore Full Planet Balance →'}</span>
        </button>
      </div>
    </>
  );
}

/* ─── Main export ─────────────────────────────────────────────────────────── */
export default function KundaliCharts({ chart, onNavigateToPlanet }: Props) {
  const { language, t, formatPlanet, formatSign, formatDignity } = useLanguage();
  const PC = usePlanetColors();
  const [style,          setStyle]          = useState<'north'|'south'>('north');
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(null);

  function handleSelectPlanet(p: string) {
    setSelectedPlanet(p === selectedPlanet ? null : p || null);
  }

  // Calculate snapshot metrics
  const PLANETS_BODY: Planet[] = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
  // Sort descending by numeric strengthScore so Strongest Planet always displays the highest-scoring planet
  const sortedByStrengthDesc = [...PLANETS_BODY].sort((a, b) =>
    (chart.planetAnalysis?.[b]?.strengthScore ?? 0) - (chart.planetAnalysis?.[a]?.strengthScore ?? 0)
  );
  const topStrongPlanet = sortedByStrengthDesc[0] || null;
  const topStrongScore = topStrongPlanet ? (chart.planetAnalysis?.[topStrongPlanet]?.strengthScore ?? 0) : null;

  // Weak/challenged planet: lowest score or marked Weak
  const sortedByStrengthAsc = [...PLANETS_BODY].sort((a, b) =>
    (chart.planetAnalysis?.[a]?.strengthScore ?? 0) - (chart.planetAnalysis?.[b]?.strengthScore ?? 0)
  );
  const explicitWeak = PLANETS_BODY.filter(p => chart.planetAnalysis?.[p]?.strengthLevel === 'Weak');
  const topWeakPlanet = explicitWeak[0] || (sortedByStrengthAsc[0] && (chart.planetAnalysis?.[sortedByStrengthAsc[0]]?.strengthScore ?? 100) < 50 ? sortedByStrengthAsc[0] : null);
  const rajYogasCount = chart.yogas.filter(y => ['RajaYoga','Mahapurusha','DhanaYoga'].includes(y.category)).length;

  return (
    <div className="fade-in">
      <div className="grid-chart-workspace">
        {/* ─── LEFT COLUMN: Chart & Style Controls ────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Controls Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div className="segmented-control" role="group" aria-label={language === 'mr' ? 'कुंडली शैली' : 'Chart style'}>
              <button
                type="button"
                className={`segmented-btn ${style === 'north' ? 'active' : ''}`}
                aria-pressed={style === 'north'}
                onClick={() => setStyle('north')}
              >
                <Landmark size={13} strokeWidth={1.75} />
                <span>{t('common.northIndian')}</span>
              </button>
              <button
                type="button"
                className={`segmented-btn ${style === 'south' ? 'active' : ''}`}
                aria-pressed={style === 'south'}
                onClick={() => setStyle('south')}
              >
                <Landmark size={13} strokeWidth={1.75} />
                <span>{t('common.southIndian')}</span>
              </button>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {language === 'mr' ? 'ग्रह पाहण्यासाठी क्लिक करा' : 'Select any planet to inspect'}
            </span>
          </div>

          {/* Crisp Birth Chart Container */}
          <div className="card" style={{ padding: '16px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div className="chart-wrapper" style={{ width: '100%', maxWidth: 536, margin: '0 auto', display: 'flex', justifyContent: 'center' }}>
              {style === 'north'
                ? <NorthIndianChart chart={chart} selectedPlanet={selectedPlanet} onSelectPlanet={handleSelectPlanet} />
                : <SouthIndianChart chart={chart} selectedPlanet={selectedPlanet} onSelectPlanet={handleSelectPlanet} />
              }
            </div>
          </div>

          {/* Planet Guide Underneath */}
          <PlanetGuide chart={chart} selectedPlanet={selectedPlanet} onSelectPlanet={handleSelectPlanet} />
        </div>

        {/* ─── RIGHT COLUMN: Chart Snapshot & Real-Time Inspector ─────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Chart Snapshot Card */}
          <div className="card">
            <div className="card-header" style={{ marginBottom: '6px' }}>
              <span className="card-title">
                <Compass size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                <span>{language === 'mr' ? 'कुंडली सारांश' : 'Chart Snapshot'}</span>
              </span>
              <span className="text-xs font-mono" style={{ color: 'var(--accent-fg)', fontWeight: 600 }}>
                {formatSign(chart.lagnaSign)} Lagna
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.84rem' }}>
              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Compass size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                  <span>{t('overview.natalLagna')}</span>
                </span>
                <span className="value" style={{ fontWeight: 600, color: 'var(--accent-fg)' }}>
                  {formatSign(chart.lagnaSign)} <span style={{ fontSize: '0.73rem', fontWeight: 400, color: 'var(--text-muted)' }}>({formatPlanet(chart.lagnaLord)})</span>
                </span>
              </div>

              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Moon size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                  <span>{t('overview.moonSign')}</span>
                </span>
                <span className="value" style={{ fontWeight: 600, color: PC.Moon }}>
                  {formatSign(chart.moonSign)}
                </span>
              </div>

              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Sun size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                  <span>{t('overview.sunSign')}</span>
                </span>
                <span className="value" style={{ fontWeight: 600, color: PC.Sun }}>
                  {formatSign(chart.sunSign)}
                </span>
              </div>

              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Orbit size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                  <span>{t('overview.nakshatraPada')}</span>
                </span>
                <span className="value tabular-nums">
                  <strong style={{ fontWeight: 600 }}>{chart.janmaNakshatra.name}</strong> · Pada {chart.janmaNakshatraPada}
                </span>
              </div>

              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Award size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                  <span>{language === 'mr' ? 'सर्वात बलवान ग्रह' : 'Strongest Planet'}</span>
                </span>
                <span className="value">
                  {topStrongPlanet ? (
                    <span className="badge badge-teal tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <PlanetGlyph planet={topStrongPlanet} size={12} color="currentColor" />
                      <span>{formatPlanet(topStrongPlanet)} ({topStrongScore}/100)</span>
                    </span>
                  ) : '—'}
                </span>
              </div>

              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <AlertTriangle size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                  <span>{language === 'mr' ? 'आव्हानात्मक ग्रह' : 'Challenged Planet'}</span>
                </span>
                <span className="value">
                  {topWeakPlanet ? (
                    <span className="badge badge-crimson" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <PlanetGlyph planet={topWeakPlanet} size={12} color="currentColor" />
                      <span>{formatPlanet(topWeakPlanet)}</span>
                    </span>
                  ) : (language === 'mr' ? 'सर्व ग्रह संतुलित' : 'Well balanced')}
                </span>
              </div>

              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Award size={13} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                  <span>{language === 'mr' ? 'प्रमुख राजयोग' : 'Important Yogas'}</span>
                </span>
                <span className="value font-mono" style={{ fontWeight: 600, color: 'var(--accent-fg)' }}>
                  {rajYogasCount} {language === 'mr' ? 'योग' : 'detected'}
                </span>
              </div>
            </div>
          </div>

          {/* Real-time Planet Inspector Card (desktop only; mobile uses slide-up bottom sheet) */}
          <div className="card desktop-only-inspector" style={{
            borderColor: selectedPlanet ? 'var(--border-brand)' : 'var(--border-hairline)',
          }}>
            <div className="card-header">
              <span className="card-title">
                <Search size={15} strokeWidth={1.75} style={{ color: 'var(--text-muted)' }} />
                <span>{language === 'mr' ? 'ग्रह सूक्ष्म परीक्षण' : 'Planet Inspector'}</span>
              </span>
              {selectedPlanet && (
                <button
                  type="button"
                  className="quiet-link-btn"
                  onClick={() => setSelectedPlanet(null)}
                >
                  <X size={12} strokeWidth={2} />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {selectedPlanet ? (() => {
              const p = selectedPlanet;
              const meta = PLANET_LABELS[p as keyof typeof PLANET_LABELS];
              const pos  = chart.planets[p as keyof typeof chart.planets];
              const analysis = chart.planetAnalysis?.[p as keyof typeof chart.planetAnalysis];
              if (!meta || !pos) return null;

              return (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                    <PlanetGlyph planet={p} size={22} color={PC[p]} />
                    <div>
                      <div style={{ fontSize: '0.98rem', fontWeight: 700, color: PC[p] }}>
                        {formatPlanet(p)} <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 400 }}>({meta.english} / {meta.sanskrit})</span>
                      </div>
                      <div className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {formatSign(pos.sign)} · H{pos.house} · {pos.dmsString}
                      </div>
                    </div>
                  </div>

                  <div className="inspector-metrics-grid">
                    <div className="inspector-metric-cell">
                      <div className="inspector-metric-label">{t('common.dignity')}</div>
                      <div className="inspector-metric-val" style={{ color: 'var(--accent-fg)' }}>
                        {formatDignity(pos.dignity)}
                      </div>
                    </div>
                    <div className="inspector-metric-cell">
                      <div className="inspector-metric-label">{t('common.strength')}</div>
                      <div className="inspector-metric-val">
                        {analysis?.strengthLevel || '—'} {analysis ? `(${analysis.strengthScore})` : ''}
                      </div>
                    </div>
                    <div className="inspector-metric-cell">
                      <div className="inspector-metric-label">{t('common.nakshatra')}</div>
                      <div className="inspector-metric-val">
                        {pos.nakshatra?.name} (P{pos.nakshatraPosition?.pada})
                      </div>
                    </div>
                    <div className="inspector-metric-cell">
                      <div className="inspector-metric-label">{language === 'mr' ? 'गती / अवस्था' : 'Motion'}</div>
                      <div className="inspector-metric-val">
                        {pos.isRetrograde ? '℞ Retrograde' : 'Direct'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })() : (
              <div className="empty-state" style={{ padding: '24px 12px' }}>
                <Orbit size={20} strokeWidth={1.5} style={{ color: 'var(--text-muted)', margin: '0 auto 8px', display: 'block' }} />
                <p>
                  {language === 'mr'
                    ? 'कुंडलीतील कोणत्याही ग्रहावर किंवा खालील चिन्हांवर क्लिक करून त्याचे सविस्तर विश्लेषण पहा.'
                    : 'Select any planet in the chart or guide to inspect its longitude, dignity, and strength.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Mobile Slide-Up Bottom Sheet ──────────────────────────────── */}
      {selectedPlanet && (
        <MobilePlanetBottomSheet
          planet={selectedPlanet}
          chart={chart}
          onClose={() => setSelectedPlanet(null)}
          onNavigateToPlanet={onNavigateToPlanet}
        />
      )}
    </div>
  );
}
