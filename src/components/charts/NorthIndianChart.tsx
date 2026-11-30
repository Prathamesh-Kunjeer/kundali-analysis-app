import React, { useState } from 'react';
import { DivisionalChart, PlanetName } from '../../types/astrology';
import { PLANETS_DATA } from '../../data/constants';
import { usePlanetColors } from '../../utils/planetColors';

interface NorthIndianChartProps {
  chart: DivisionalChart;
  highlightHouse?: number;
  onHouseClick?: (houseNum: number) => void;
}

export const NorthIndianChart: React.FC<NorthIndianChartProps> = ({
  chart,
  highlightHouse,
  onHouseClick
}) => {
  const JEWEL_COLORS = usePlanetColors();
  const [hoveredHouse, setHoveredHouse] = useState<number | null>(null);

  // House centers & text anchor positions in 400x400 canvas
  const houseCentroids: Record<number, { x: number; y: number; rashiX: number; rashiY: number }> = {
    1: { x: 200, y: 100, rashiX: 200, rashiY: 178 },
    2: { x: 100, y: 44,  rashiX: 100, rashiY: 80  },
    3: { x: 44,  y: 100, rashiX: 80,  rashiY: 100 },
    4: { x: 100, y: 200, rashiX: 178, rashiY: 200 },
    5: { x: 44,  y: 300, rashiX: 80,  rashiY: 300 },
    6: { x: 100, y: 356, rashiX: 100, rashiY: 320 },
    7: { x: 200, y: 300, rashiX: 200, rashiY: 222 },
    8: { x: 300, y: 356, rashiX: 300, rashiY: 320 },
    9: { x: 356, y: 300, rashiX: 320, rashiY: 300 },
    10: { x: 300, y: 200, rashiX: 222, rashiY: 200 },
    11: { x: 356, y: 100, rashiX: 320, rashiY: 100 },
    12: { x: 300, y: 44,  rashiX: 300, rashiY: 80  }
  };

  // 12 House polygon points in 400x400 coordinate space
  const housePolygons: Record<number, string> = {
    1: '200,0 300,100 200,200 100,100',
    2: '0,0 200,0 100,100',
    3: '0,0 0,200 100,100',
    4: '0,200 100,100 200,200 100,300',
    5: '0,200 0,400 100,300',
    6: '0,400 200,400 100,300',
    7: '200,400 100,300 200,200 300,300',
    8: '200,400 400,400 300,300',
    9: '400,200 400,400 300,300',
    10: '400,200 300,300 200,200 300,100',
    11: '400,0 400,200 300,100',
    12: '200,0 400,0 300,100'
  };

  const getPlanetShort = (name: PlanetName): string => {
    const map: Record<string, string> = {
      Sun: 'Su',
      Moon: 'Mo',
      Mars: 'Ma',
      Mercury: 'Me',
      Jupiter: 'Ju',
      Venus: 'Ve',
      Saturn: 'Sa',
      Rahu: 'Ra',
      Ketu: 'Ke',
      Ascendant: 'As'
    };
    return map[name] || name.substring(0, 2);
  };

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '440px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg
        viewBox="0 0 424 424"
        className="chart-svg"
        style={{
          width: '100%',
          height: 'auto',
          display: 'block',
          margin: '0 auto',
        }}
        role="img"
        aria-label="Divisional Kundali Chart"
      >
        {/* Outer Frame: theme-aware background and border */}
        <rect
          x="2"
          y="2"
          width="420"
          height="420"
          rx="4"
          fill="var(--chart-frame-bg, #FFFDF9)"
          stroke="var(--chart-frame-outer, #2C241E)"
          strokeWidth="2"
        />
        {/* Inner Frame */}
        <rect
          x="8"
          y="8"
          width="408"
          height="408"
          rx="2"
          fill="none"
          stroke="var(--chart-frame-inner, #B89B72)"
          strokeWidth="1"
        />

        <g transform="translate(12, 12)">
          {/* Subtle tint on House 1 (Lagna) */}
          <polygon
            points={housePolygons[1]}
            fill="var(--chart-lagna-tint, #F6EFE2)"
          />

          {/* 12 House Interactive Polygons */}
          {chart.houses.map((house) => {
            const hNum = house.houseNumber;
            const isHovered = hoveredHouse === hNum;
            const isHighlighted = highlightHouse === hNum;
            const cx = houseCentroids[hNum].x;
            const cy = houseCentroids[hNum].y;
            const pCount = house.planets.length;

            return (
              <g
                key={hNum}
                onClick={() => onHouseClick && onHouseClick(hNum)}
                onMouseEnter={() => setHoveredHouse(hNum)}
                onMouseLeave={() => setHoveredHouse(null)}
                style={{ cursor: 'pointer' }}
              >
                <polygon
                  points={housePolygons[hNum]}
                  fill={
                    isHighlighted
                      ? 'rgba(184, 155, 114, 0.28)'
                      : isHovered
                      ? 'rgba(184, 155, 114, 0.16)'
                      : 'transparent'
                  }
                  stroke="var(--chart-line, #8C6D46)"
                  strokeWidth={isHovered || isHighlighted ? '1.8' : '1.25'}
                  style={{ transition: 'all 0.15s ease' }}
                />

                {/* Crisp Rashi Number in Inner Corner */}
                <text
                  x={houseCentroids[hNum].rashiX}
                  y={houseCentroids[hNum].rashiY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--chart-rashi-text, #6B5335)"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="Inter, sans-serif"
                >
                  {house.rashiNumber}
                </text>

                {/* Lagna ASC pill badge on House 1 */}
                {hNum === 1 && (
                  <g transform="translate(200, 16)">
                    <rect
                      x="-15"
                      y="-7"
                      width="30"
                      height="14"
                      rx="7"
                      fill="var(--chart-pill-bg, #2C241E)"
                    />
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="var(--chart-pill-text, #FFFDF9)"
                      fontSize="8"
                      fontWeight="700"
                      letterSpacing="0.8px"
                      fontFamily="Inter, sans-serif"
                    >
                      ASC
                    </text>
                  </g>
                )}

                {/* Density-Aware Occupying Planets */}
                {house.planets.map((p, idx) => {
                  const color = JEWEL_COLORS[p.name] || '#2C241E';
                  const retroStr = p.isRetrograde ? 'R' : '';
                  const combustStr = p.isCombust ? '*' : '';
                  const indicators = `${retroStr}${combustStr}`;
                  const label = getPlanetShort(p.name);

                  let px = cx;
                  let py = cy;
                  let fontSize = 9;

                  if (pCount <= 2) {
                    const lineGap = 13;
                    py = cy - ((pCount - 1) * lineGap) / 2 + idx * lineGap;
                    fontSize = 9.5;
                  } else if (pCount <= 4) {
                    const colOffset = 18;
                    const rowGap = 12;
                    const startY = cy - rowGap / 2;
                    if (pCount === 3) {
                      if (idx === 0) { px = cx - colOffset; py = startY; }
                      else if (idx === 1) { px = cx + colOffset; py = startY; }
                      else { px = cx; py = startY + rowGap; }
                    } else {
                      const c = idx % 2;
                      const r = Math.floor(idx / 2);
                      px = c === 0 ? cx - colOffset : cx + colOffset;
                      py = startY + r * rowGap;
                    }
                    fontSize = 8.2;
                  } else {
                    const colOffset = 16;
                    const rowGap = 10;
                    const rows = Math.ceil(pCount / 2);
                    const startY = cy - ((rows - 1) * rowGap) / 2;
                    const c = idx % 2;
                    const r = Math.floor(idx / 2);
                    const isLastOdd = (pCount % 2 === 1) && (idx === pCount - 1);
                    px = isLastOdd ? cx : (c === 0 ? cx - colOffset : cx + colOffset);
                    py = startY + r * rowGap;
                    fontSize = 7.2;
                  }

                  return (
                    <text
                      key={p.name}
                      x={px}
                      y={py}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={color}
                      fontSize={fontSize}
                      fontWeight="700"
                      fontFamily="Inter, system-ui, sans-serif"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      <tspan>{label}</tspan>
                      {indicators && (
                        <tspan fontSize={fontSize * 0.75} fontWeight="800" dy="-2.5">
                          {indicators}
                        </tspan>
                      )}
                    </text>
                  );
                })}
              </g>
            );
          })}

          {/* Crisp perimeter line 1.25px #8C6D46 */}
          <rect
            x="0"
            y="0"
            width="400"
            height="400"
            fill="none"
            stroke="#8C6D46"
            strokeWidth="1.25"
          />
        </g>
      </svg>

      {/* Editorial Legend Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '10px',
          padding: '6px 14px',
          background: '#FFFDF9',
          border: '1px solid #E8DFD1',
          borderRadius: '6px',
          fontSize: '0.78rem',
          color: '#6B5335',
          width: '100%',
          maxWidth: '424px',
        }}
      >
        <span>
          <strong style={{ color: '#2C241E', fontFamily: 'Cinzel, serif' }}>{chart.sanskritTitle}</strong>
        </span>
        <span style={{ display: 'flex', gap: '10px' }}>
          <span><strong style={{ color: '#C2410C' }}>[R]</strong> Retro</span>
          <span><strong style={{ color: '#B91C1C' }}>*</strong> Combust</span>
        </span>
      </div>
    </div>
  );
};
