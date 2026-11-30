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
  Sparkles,
  Zap,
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

const SIGN_SYM: Record<string, string> = {
  Aries:'♈',Taurus:'♉',Gemini:'♊',Cancer:'♋',Leo:'♌',Virgo:'♍',
  Libra:'♎',Scorpio:'♏',Sagittarius:'♐',Capricorn:'♑',Aquarius:'♒',Pisces:'♓',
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

/* ─── Editorial Double-Line Frame ────────────────────────────────────────── */
function EditorialDoubleFrame({ size }: { size: number }) {
  return (
    <g>
      {/* Outer frame: theme-aware background and border */}
      <rect
        x={2}
        y={2}
        width={size - 4}
        height={size - 4}
        rx={4}
        fill="var(--chart-frame-bg, #FFFDF9)"
        stroke="var(--chart-frame-outer, #2C241E)"
        strokeWidth={2}
      />
      {/* Inner frame: 1px muted bronze with 6px gap */}
      <rect
        x={8}
        y={8}
        width={size - 16}
        height={size - 16}
        rx={2}
        fill="none"
        stroke="var(--chart-frame-inner, #B89B72)"
        strokeWidth={1}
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

      {/* Classical North Indian diamond-and-triangle lines */}
      {LINES.map(([[x1,y1],[x2,y2]], i) => (
        <line
          key={i}
          x1={PAD + x1}
          y1={PAD + y1}
          x2={PAD + x2}
          y2={PAD + y2}
          stroke="var(--chart-line, #8C6D46)"
          strokeWidth={1.25}
          strokeLinecap="round"
        />
      ))}
      <rect
        x={PAD}
        y={PAD}
        width={S}
        height={S}
        fill="none"
        stroke="var(--chart-line, #8C6D46)"
        strokeWidth={1.25}
      />

      {/* House 1 (Lagna) clean ASC pill badge */}
      <g transform={`translate(${PAD + S2}, ${PAD + 18})`}>
        <rect
          x={-17}
          y={-8}
          width={34}
          height={16}
          rx={8}
          fill="var(--chart-pill-bg, #2C241E)"
        />
        <text
          x={0}
          y={0}
          textAnchor="middle"
          dominantBaseline="central"
          fill="var(--chart-pill-text, #FFFDF9)"
          fontSize={8.5}
          fontWeight="700"
          letterSpacing="0.8px"
          fontFamily="Inter, sans-serif"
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
              fill="var(--chart-rashi-text, #6B5335)"
              fontSize="12"
              fontFamily="Inter, sans-serif"
              fontWeight="600"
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

            {/* House hover tooltip */}
            {hoveredHouse === h.n && (
              <g pointerEvents="none">
                <rect
                  x={tx - 65}
                  y={ty - 58}
                  width={130}
                  height={48}
                  rx={6}
                  fill="var(--chart-frame-bg, #FFFDF9)"
                  stroke="var(--chart-frame-inner, #B89B72)"
                  strokeWidth={1}
                  filter="drop-shadow(0 4px 12px rgba(44, 36, 30, 0.15))"
                />
                <text
                  x={tx}
                  y={ty - 44}
                  textAnchor="middle"
                  fill="var(--chart-frame-outer, #2C241E)"
                  fontSize={8.5}
                  fontWeight="700"
                  fontFamily="Cinzel, serif"
                >
                  House {h.n} · {sign}
                </text>
                <text
                  x={tx}
                  y={ty - 30}
                  textAnchor="middle"
                  fill="#6B5335"
                  fontSize={7.5}
                  fontFamily="Inter, sans-serif"
                >
                  {planets.length ? planets.map(p => PLANET_LABELS[p as keyof typeof PLANET_LABELS]?.english).join(', ') : 'Empty'}
                </text>
                <text
                  x={tx}
                  y={ty - 18}
                  textAnchor="middle"
                  fill="#8C6D46"
                  fontSize={7}
                  fontFamily="Inter, sans-serif"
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

      {/* Internal Grid Lines */}
      {[1,2,3].map(i => (
        <g key={i}>
          <line
            x1={PAD + cellS * i}
            y1={PAD}
            x2={PAD + cellS * i}
            y2={PAD + S}
            stroke="var(--chart-line, #8C6D46)"
            strokeWidth={1.25}
          />
          <line
            x1={PAD}
            y1={PAD + cellS * i}
            x2={PAD + S}
            y2={PAD + cellS * i}
            stroke="var(--chart-line, #8C6D46)"
            strokeWidth={1.25}
          />
        </g>
      ))}
      <rect
        x={PAD}
        y={PAD}
        width={S}
        height={S}
        fill="none"
        stroke="var(--chart-line, #8C6D46)"
        strokeWidth={1.25}
      />

      {/* Center Box with Editorial Typography */}
      <rect
        x={PAD + cellS}
        y={PAD + cellS}
        width={cellS * 2}
        height={cellS * 2}
        fill="var(--chart-frame-bg, #FFFDF9)"
      />
      <rect
        x={PAD + cellS + 5}
        y={PAD + cellS + 5}
        width={cellS * 2 - 10}
        height={cellS * 2 - 10}
        fill="none"
        stroke="var(--chart-frame-inner, #B89B72)"
        strokeWidth={0.75}
      />
      <text
        x={PAD + S / 2}
        y={PAD + S / 2 - 7}
        textAnchor="middle"
        fill="var(--chart-frame-outer, #2C241E)"
        fontSize={12}
        fontWeight="700"
        fontFamily="Cinzel, serif"
        letterSpacing="1px"
      >
        JYOTISHVEDA
      </text>
      <text
        x={PAD + S / 2}
        y={PAD + S / 2 + 11}
        textAnchor="middle"
        fill="var(--chart-rashi-text, #8C6D46)"
        fontSize={8.5}
        fontWeight="500"
        fontFamily="Inter, sans-serif"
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

            {/* Lagna ASC pill badge */}
            {isLagna && (
              <g transform={`translate(${cx + 20}, ${cy + 14})`}>
                <rect
                  x={-13}
                  y={-7}
                  width={26}
                  height={14}
                  rx={7}
                  fill="var(--chart-pill-bg, #2C241E)"
                />
                <text
                  x={0}
                  y={0}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--chart-pill-text, #FFFDF9)"
                  fontSize={7.5}
                  fontWeight="700"
                  letterSpacing="0.5px"
                  fontFamily="Inter, sans-serif"
                >
                  ASC
                </text>
              </g>
            )}

            {/* Sign Symbol (subtle at bottom left) */}
            <text
              x={cx + 8}
              y={cy + cellS - 8}
              fill="var(--chart-frame-inner, #B89B72)"
              fontSize={11}
              fontFamily="serif"
              opacity={0.65}
            >
              {SIGN_SYM[sign] ?? ''}
            </text>

            {/* Sign Abbreviation & House number at top right */}
            <text
              x={cx + cellS - 8}
              y={cy + 14}
              textAnchor="end"
              fill="var(--chart-frame-outer, #6B5335)"
              fontSize={9.5}
              fontWeight="600"
              fontFamily="Inter, sans-serif"
            >
              {sign.substring(0, 3).toUpperCase()}
            </text>
            <text
              x={cx + cellS - 8}
              y={cy + 25}
              textAnchor="end"
              fill="var(--chart-rashi-text, #8C6D46)"
              fontSize={7.5}
              fontWeight="500"
              fontFamily="Inter, sans-serif"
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

            {/* Hover Tooltip */}
            {isHov && (
              <g pointerEvents="none">
                <rect
                  x={mx - 60}
                  y={cy - 44}
                  width={120}
                  height={40}
                  rx={5}
                  fill="#FFFDF9"
                  stroke="#B89B72"
                  strokeWidth={1}
                  filter="drop-shadow(0 4px 12px rgba(44, 36, 30, 0.15))"
                />
                <text
                  x={mx}
                  y={cy - 31}
                  textAnchor="middle"
                  fill="#2C241E"
                  fontSize={8}
                  fontWeight="700"
                  fontFamily="Cinzel, serif"
                >
                  H{houseData?.number} · {sign}
                </text>
                <text
                  x={mx}
                  y={cy - 18}
                  textAnchor="middle"
                  fill="#6B5335"
                  fontSize={7}
                  fontFamily="Inter, sans-serif"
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
    <div className="card" style={{ marginTop:'1.25rem' }}>
      <div className="card-title mb-2" style={{ fontSize:'0.88rem' }}>{t('charts.planetGuide')}</div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:'0.45rem', marginBottom:'0.75rem' }}>
        {PLANET_ORDER.map(p => {
          const meta = PLANET_LABELS[p as keyof typeof PLANET_LABELS];
          const pos  = chart.planets[p as keyof typeof chart.planets];
          if (!meta || !pos) return null;
          const isSelected = selectedPlanet === p;
          return (
            <button key={p}
              onClick={() => onSelectPlanet(isSelected ? '' : p)}
              className="planet-quick-guide-btn"
              style={{
                background: isSelected ? `${PC[p]}22` : 'var(--surface-overlay)',
                border:`1.5px solid ${isSelected ? PC[p] : 'var(--border-subtle)'}`,
              }}>
              <span style={{ fontSize:'1.25rem', lineHeight:1, color:PC[p] }}>{GLYPHS[p]}</span>
              <span style={{ fontSize:'0.72rem', fontWeight:600, color: isSelected ? PC[p] : 'var(--text-secondary)' }}>
                {formatPlanet(p)}
              </span>
              <span style={{ fontSize:'0.65rem', color:'var(--text-muted)' }}>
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

        const deg  = pos.degreeInSign;
        const degD = Math.floor(deg), degM = Math.floor((deg - degD) * 60);
        const degStr = `${degD}°${String(degM).padStart(2,'0')}'`;

        return (
          <div className="planet-guide-inline-detail" style={{
            padding:'0.9rem 1.05rem', borderRadius:'var(--radius-sm)',
            background:`${PC[p]}11`, border:`1.5px solid ${PC[p]}44`,
            display:'grid', gridTemplateColumns:'auto 1fr', gap:'0.75rem 1.25rem',
            alignItems:'start',
          }}>
            {/* Big glyph */}
            <div style={{ lineHeight:1, color:PC[p], gridRow:'1/3', display:'grid', placeItems:'center' }}>
              <PlanetGlyph planet={p} size={36} color={PC[p]} />
            </div>
            {/* Name + sign */}
            <div>
              <div style={{ fontWeight:700, fontSize:'1.05rem', color:PC[p] }}>
                {formatPlanet(p)} <span style={{ fontSize:'0.82rem', fontWeight:500, color:'var(--text-muted)' }}>({meta.english} / {meta.sanskrit})</span>
              </div>
              <div style={{ fontSize:'0.82rem', color:'var(--text-secondary)', marginTop:'0.2rem' }}>
                <b>{formatSign(pos.sign)}</b> · {t('common.house')} {pos.house} · {degStr}
                {pos.isRetrograde && <span className="badge badge-violet" style={{ marginLeft:'0.4rem', fontSize:'0.68rem' }}>℞ {t('common.retrograde')}</span>}
                {pos.isCombust    && <span className="badge badge-crimson inline-flex items-center gap-1" style={{ marginLeft:'0.3rem', fontSize:'0.68rem' }}><Flame size={10} /> {t('common.combust')}</span>}
              </div>
            </div>
            {/* Detail grid */}
            <div style={{ gridColumn:'2', display:'flex', flexWrap:'wrap', gap:'0.6rem', fontSize:'0.78rem' }}>
              {[
                { label: t('common.nakshatra'), value:`${pos.nakshatra?.name ?? '—'} (${t('common.pada')} ${pos.nakshatraPosition?.pada ?? '—'})` },
                { label: t('common.dignity'),   value: formatDignity(pos.dignity) },
                { label: t('common.strength'),  value: analysis?.strengthLevel ?? '—' },
              ].map(({ label, value }) => (
                <div key={label} style={{ background:'var(--surface-overlay)', borderRadius:'var(--radius-xs)', padding:'0.3rem 0.65rem' }}>
                  <div style={{ color:'var(--text-muted)', fontSize:'0.68rem' }}>{label}</div>
                  <div style={{ color:'var(--text-primary)', fontWeight:600 }}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      <p className="text-xs text-muted mt-3">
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

  // Scroll-lock body while open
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
          <div
            className="sheet-planet-avatar"
            style={{
              background: `${PC[p]}20`,
              borderColor: PC[p],
              color: PC[p],
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <PlanetGlyph planet={p} size={24} color={PC[p]} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
              <h3 id="mobile-sheet-title" style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: PC[p] }}>
                {formatPlanet(p)}
              </h3>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                ({meta.english} / {meta.sanskrit})
              </span>
              {pos.isRetrograde && <span className="badge badge-violet" style={{ fontSize: '0.68rem' }}>℞ Retro</span>}
              {pos.isCombust && <span className="badge badge-crimson inline-flex items-center gap-1" style={{ fontSize: '0.68rem' }}><Flame size={10} /> Combust</span>}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              <b>{formatSign(pos.sign)}</b> · {t('common.house')} {pos.house} · {pos.dmsString}
            </div>
          </div>
          <button
            className="btn btn-ghost"
            style={{ padding: '0.25rem 0.55rem', display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}
            onClick={onClose}
            aria-label="Close inspector"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <div className="sheet-metrics-grid">
          <div className="sheet-metric-card">
            <div className="metric-label">{t('common.dignity')}</div>
            <div className="metric-val text-gold">{formatDignity(pos.dignity)}</div>
          </div>
          <div className="sheet-metric-card">
            <div className="metric-label">{t('common.strength')}</div>
            <div className="metric-val">
              {analysis?.strengthLevel || '—'} ({analysis?.strengthScore ?? '—'}/100)
            </div>
          </div>
          <div className="sheet-metric-card">
            <div className="metric-label">{t('common.nakshatra')}</div>
            <div className="metric-val">
              {pos.nakshatra?.name} (P{pos.nakshatraPosition?.pada})
            </div>
          </div>
          <div className="sheet-metric-card">
            <div className="metric-label">{language === 'mr' ? 'गती / अवस्था' : 'Motion'}</div>
            <div className="metric-val">
              {pos.isRetrograde ? '℞ Retrograde' : 'Direct'}
            </div>
          </div>
        </div>

        <button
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
  const topWeakScore = topWeakPlanet ? (chart.planetAnalysis?.[topWeakPlanet]?.strengthScore ?? 0) : null;
  const rajYogasCount = chart.yogas.filter(y => ['RajaYoga','Mahapurusha','DhanaYoga'].includes(y.category)).length;

  return (
    <div className="fade-in">
      <div className="grid-chart-workspace">
        {/* ─── LEFT COLUMN: Chart & Style Controls ────────────────────────── */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>
          {/* Controls Bar */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'0.75rem' }}>
            <div style={{ display:'flex', gap:'0.5rem' }}>
              <button
                className={`btn ${style === 'north' ? 'btn-secondary' : 'btn-ghost'} inline-flex items-center gap-1.5`}
                style={{ fontSize:'0.82rem', padding:'0.35rem 0.85rem' }}
                aria-pressed={style === 'north'}
                onClick={() => setStyle('north')}
              >
                <Landmark size={14} />
                <span>{t('common.northIndian')}</span>
              </button>
              <button
                className={`btn ${style === 'south' ? 'btn-secondary' : 'btn-ghost'} inline-flex items-center gap-1.5`}
                style={{ fontSize:'0.82rem', padding:'0.35rem 0.85rem' }}
                aria-pressed={style === 'south'}
                onClick={() => setStyle('south')}
              >
                <Landmark size={14} />
                <span>{t('common.southIndian')}</span>
              </button>
            </div>
            <span style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>
              {language === 'mr' ? 'ग्रह पाहण्यासाठी त्यावर क्लिक करा' : 'Click any planet to inspect'}
            </span>
          </div>

          {/* Large Birth Chart Container */}
          <div className="card card-hero" style={{ padding:'1.75rem 1.25rem', display:'flex', justifyContent:'center', alignItems:'center' }}>
            <div className="chart-wrapper" style={{ width:'100%', maxWidth:536, margin:'0 auto', display:'flex', justifyContent:'center' }}>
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
        <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>
          {/* Chart Snapshot Card */}
          <div className="card">
            <div className="card-header">
              <span className="card-title flex items-center gap-2">
                <Sparkles size={16} color="var(--brand-400)" />
                <span>{language === 'mr' ? 'कुंडली सारांश' : 'Chart Snapshot'}</span>
              </span>
              <span className="badge badge-gold">{formatSign(chart.lagnaSign)} Lagna</span>
            </div>

            <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem', fontSize:'0.84rem' }}>
              {/* Lagna */}
              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Compass size={13} strokeWidth={1.75} style={{ color: 'var(--brand-400)' }} />
                  <span>{t('overview.natalLagna')}</span>
                </span>
                <span className="value font-bold text-gold">
                  {formatSign(chart.lagnaSign)} <span style={{ fontSize:'0.72rem', fontWeight:400, color:'var(--text-muted)' }}>({formatPlanet(chart.lagnaLord)})</span>
                </span>
              </div>

              {/* Moon Sign */}
              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Moon size={13} strokeWidth={1.75} style={{ color: PC.Moon }} />
                  <span>{t('overview.moonSign')}</span>
                </span>
                <span className="value font-bold" style={{ color: PC.Moon }}>
                  {formatSign(chart.moonSign)}
                </span>
              </div>

              {/* Sun Sign */}
              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Sun size={13} strokeWidth={1.75} style={{ color: PC.Sun }} />
                  <span>{t('overview.sunSign')}</span>
                </span>
                <span className="value font-bold" style={{ color: PC.Sun }}>
                  {formatSign(chart.sunSign)}
                </span>
              </div>

              {/* Birth Nakshatra */}
              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Sparkles size={13} strokeWidth={1.75} style={{ color: 'var(--brand-400)' }} />
                  <span>{t('overview.nakshatraPada')}</span>
                </span>
                <span className="value">
                  <b>{chart.janmaNakshatra.name}</b> · Pada {chart.janmaNakshatraPada}
                </span>
              </div>

              <div className="divider" style={{ margin:'0.35rem 0' }} />

              {/* Strongest Planet */}
              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Award size={13} strokeWidth={1.75} style={{ color: 'var(--semantic-supportive-fg)' }} />
                  <span>{language === 'mr' ? 'सर्वात बलवान ग्रह' : 'Strongest Planet'}</span>
                </span>
                <span className="value">
                  {topStrongPlanet ? (
                    <span className="badge badge-teal" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <PlanetGlyph planet={topStrongPlanet} size={13} color="currentColor" />
                      <span>{formatPlanet(topStrongPlanet)} ({topStrongScore}/100)</span>
                    </span>
                  ) : '—'}
                </span>
              </div>

              {/* Challenged Planet */}
              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <AlertTriangle size={13} strokeWidth={1.75} style={{ color: 'var(--semantic-challenging-fg)' }} />
                  <span>{language === 'mr' ? 'आव्हानात्मक ग्रह' : 'Challenged Planet'}</span>
                </span>
                <span className="value">
                  {topWeakPlanet ? (
                    <span className="badge badge-crimson" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <PlanetGlyph planet={topWeakPlanet} size={13} color="currentColor" />
                      <span>{formatPlanet(topWeakPlanet)}</span>
                    </span>
                  ) : (language === 'mr' ? 'सर्व ग्रह संतुलित' : 'Well balanced')}
                </span>
              </div>

              {/* Raj Yoga Count */}
              <div className="info-row">
                <span className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Award size={13} strokeWidth={1.75} style={{ color: 'var(--brand-400)' }} />
                  <span>{language === 'mr' ? 'प्रमुख राजयोग' : 'Important Yogas'}</span>
                </span>
                <span className="value font-bold text-gold">
                  {rajYogasCount} {language === 'mr' ? 'योग' : 'detected'}
                </span>
              </div>
            </div>
          </div>

          {/* Real-time Planet Inspector Card (desktop only; mobile uses slide-up bottom sheet) */}
          <div className="card desktop-only-inspector" style={{
            background: selectedPlanet ? `${PC[selectedPlanet]}0d` : 'var(--surface-raised)',
            borderColor: selectedPlanet ? `${PC[selectedPlanet]}55` : 'var(--border-subtle)',
            transition: 'all 0.2s ease',
          }}>
            <div className="card-header">
              <span className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <Search size={15} strokeWidth={1.75} style={{ color: 'var(--brand-400)' }} />
                <span>{language === 'mr' ? 'ग्रह सूक्ष्म परीक्षण' : 'Planet Inspector'}</span>
              </span>
              {selectedPlanet && (
                <button
                  className="btn btn-ghost"
                  style={{ fontSize:'0.7rem', padding:'0.15rem 0.45rem', display: 'inline-flex', alignItems: 'center', gap: 3 }}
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
                  <div style={{ display:'flex', alignItems:'center', gap:'0.85rem', marginBottom:'1rem' }}>
                    <div style={{
                      width:52, height:52, borderRadius:'50%',
                      background:`${PC[p]}20`, border:`2px solid ${PC[p]}`,
                      display:'grid', placeItems:'center', color:PC[p],
                      boxShadow:`0 0 16px ${PC[p]}33`,
                    }}>
                      <PlanetGlyph planet={p} size={28} color={PC[p]} />
                    </div>
                    <div>
                      <div style={{ fontSize:'1.15rem', fontWeight:800, color:PC[p] }}>
                        {formatPlanet(p)} <span style={{ fontSize:'0.78rem', color:'var(--text-muted)', fontWeight:500 }}>({meta.english} / {meta.sanskrit})</span>
                      </div>
                      <div style={{ fontSize:'0.8rem', color:'var(--text-secondary)', marginTop:'0.15rem' }}>
                        <b>{formatSign(pos.sign)}</b> · {t('common.house')} {pos.house} · {pos.dmsString}
                      </div>
                    </div>
                  </div>

                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.6rem', fontSize:'0.8rem' }}>
                    <div style={{ background:'var(--surface-overlay)', padding:'0.5rem 0.7rem', borderRadius:'var(--radius-sm)' }}>
                      <div style={{ fontSize:'0.68rem', color:'var(--text-muted)' }}>{t('common.dignity')}</div>
                      <div style={{ fontWeight:700, color:'var(--brand-400)', marginTop:'0.1rem' }}>
                        {formatDignity(pos.dignity)}
                      </div>
                    </div>
                    <div style={{ background:'var(--surface-overlay)', padding:'0.5rem 0.7rem', borderRadius:'var(--radius-sm)' }}>
                      <div style={{ fontSize:'0.68rem', color:'var(--text-muted)' }}>{t('common.strength')}</div>
                      <div style={{ fontWeight:700, color:'var(--text-primary)', marginTop:'0.1rem' }}>
                        {analysis?.strengthLevel || '—'}
                      </div>
                    </div>
                    <div style={{ background:'var(--surface-overlay)', padding:'0.5rem 0.7rem', borderRadius:'var(--radius-sm)' }}>
                      <div style={{ fontSize:'0.68rem', color:'var(--text-muted)' }}>{t('common.nakshatra')}</div>
                      <div style={{ fontWeight:600, color:'var(--text-primary)', marginTop:'0.1rem' }}>
                        {pos.nakshatra?.name} (P{pos.nakshatraPosition?.pada})
                      </div>
                    </div>
                    <div style={{ background:'var(--surface-overlay)', padding:'0.5rem 0.7rem', borderRadius:'var(--radius-sm)' }}>
                      <div style={{ fontSize:'0.68rem', color:'var(--text-muted)' }}>{language === 'mr' ? 'गती / अवस्था' : 'Motion'}</div>
                      <div style={{ fontWeight:600, color:'var(--text-primary)', marginTop:'0.1rem' }}>
                        {pos.isRetrograde ? '℞ Retrograde' : 'Direct'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })() : (
              <div style={{ textAlign:'center', padding:'1.5rem 1rem', color:'var(--text-muted)', fontSize:'0.83rem' }}>
                <div style={{ display: 'grid', placeItems: 'center', marginBottom: '0.5rem' }}>
                  <Orbit size={32} strokeWidth={1.5} style={{ color: 'var(--brand-400)' }} />
                </div>
                <p style={{ margin:0, lineHeight:1.5 }}>
                  {language === 'mr'
                    ? 'कुंडलीतील कोणत्याही ग्रहावर किंवा खालील चिन्हांवर क्लिक करून त्याचे सविस्तर विश्लेषण पहा.'
                    : 'Click any planet in the Kundali chart or guide below to inspect its detailed metrics.'}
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
