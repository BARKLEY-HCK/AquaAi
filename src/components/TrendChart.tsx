import { useId, useMemo, useState } from 'react';
import type { DataOrigin, WaterMeasurement } from '../types';

interface TrendChartProps {
  measurements: WaterMeasurement[];
  sourceName: string;
  origin?: DataOrigin;
}

export function TrendChart({ measurements, sourceName, origin }: TrendChartProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const gradientId = useId();

  const ordered = useMemo(() => {
    return [...measurements].sort((a, b) => {
      const cmp = a.measurementDate.localeCompare(b.measurementDate);
      return cmp !== 0 ? cmp : a.createdAt.localeCompare(b.createdAt);
    });
  }, [measurements]);

  const stats = useMemo(() => {
    const ecVals = ordered
      .map((m) => m.ec)
      .filter((v): v is number => v !== null);
    const tdsVals = ordered
      .map((m) => m.tds)
      .filter((v): v is number => v !== null);

    const latestEc = ecVals.length > 0 ? ecVals[ecVals.length - 1] : null;
    const prevEc = ecVals.length > 1 ? ecVals[ecVals.length - 2] : null;
    const ecDelta =
      latestEc !== null && prevEc !== null
        ? Number((latestEc - prevEc).toFixed(1))
        : null;
    const latestTds = tdsVals.length > 0 ? tdsVals[tdsVals.length - 1] : null;

    return { latestEc, ecDelta, latestTds };
  }, [ordered]);

  if (ordered.length === 0) {
    return (
      <div className="ag-panel p-6 text-sm text-[#94A3B8]">
        No readings logged yet for <span className="text-[#F1F5F9] font-medium">{sourceName}</span>. Record an EC or TDS measurement to start tracking trends over time.
      </div>
    );
  }

  const width = 680;
  const height = 236;
  const pad = { top: 22, right: 24, bottom: 34, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const numericValues = ordered.flatMap((m) =>
    [m.ec, m.tds].filter((v): v is number => v !== null)
  );
  const maxVal = Math.max(1200, ...numericValues, 1000) * 1.15;

  const xFor = (i: number) =>
    ordered.length === 1
      ? pad.left + plotW / 2
      : pad.left + (i / (ordered.length - 1)) * plotW;

  const yFor = (val: number) =>
    pad.top + plotH - Math.min(1, Math.max(0, val / maxVal)) * plotH;

  const ecCoords = ordered
    .map((m, i) => (m.ec !== null ? { x: xFor(i), y: yFor(m.ec) } : null))
    .filter((p): p is { x: number; y: number } => p !== null);

  const ecPoints = ecCoords.map((p) => `${p.x},${p.y}`);
  const ecAreaPoints =
    ecCoords.length > 1
      ? `${ecCoords[0].x},${pad.top + plotH} ${ecPoints.join(' ')} ${
          ecCoords[ecCoords.length - 1].x
        },${pad.top + plotH}`
      : '';

  const tdsPoints = ordered
    .map((m, i) => (m.tds !== null ? `${xFor(i)},${yFor(m.tds)}` : null))
    .filter((p): p is string => p !== null);

  const who1000Y = yFor(1000);
  const who600Y = yFor(600);
  const activeIdx =
    selectedIdx !== null && selectedIdx < ordered.length
      ? selectedIdx
      : ordered.length - 1;
  const activeReading = ordered[activeIdx];

  return (
    <div className="ag-panel p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm sm:text-base font-semibold text-[#F1F5F9]">
              EC & TDS Measurement Trajectory
            </h4>
            {origin && (
              <span
                className={`text-xs font-medium ${
                  origin === 'simulated' ? 'text-[#94A3B8]' : 'text-[#38D9E6]'
                }`}
              >
                · {origin === 'simulated' ? 'Simulated Demo' : 'Community Data'}
              </span>
            )}
          </div>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            WHO TDS lines (600 & 1,000 mg/L) indicate taste guidance only, not health thresholds. Tap or hover a point to inspect values.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#F1F5F9] shrink-0">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3.5 h-0.5 bg-[#38D9E6] inline-block" />
            EC (µS/cm)
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3.5 h-0.5 border-t-2 border-dashed border-[#00C2B8] inline-block" />
            TDS (mg/L)
          </span>
        </div>
      </div>

      {/* Compact metric summary strip */}
      <div className="grid grid-cols-3 divide-x divide-[#1F3756] border border-[#1F3756] bg-[#0B172A] rounded-lg">
        <div className="px-3 py-2.5 sm:px-4">
          <div className="text-[11px] text-[#94A3B8]">Latest EC</div>
          <div className="text-sm sm:text-base font-semibold font-mono-tabular text-[#38D9E6] mt-0.5">
            {stats.latestEc !== null ? `${stats.latestEc} µS/cm` : '—'}
          </div>
        </div>
        <div className="px-3 py-2.5 sm:px-4">
          <div className="text-[11px] text-[#94A3B8]">Recent EC Shift</div>
          <div className="text-sm sm:text-base font-semibold font-mono-tabular text-[#F1F5F9] mt-0.5">
            {stats.ecDelta !== null
              ? `${stats.ecDelta > 0 ? '+' : ''}${stats.ecDelta} µS/cm`
              : ordered.length === 1
                ? 'Baseline'
                : '—'}
          </div>
        </div>
        <div className="px-3 py-2.5 sm:px-4">
          <div className="text-[11px] text-[#94A3B8]">Latest TDS</div>
          <div className="text-sm sm:text-base font-semibold font-mono-tabular text-[#00C2B8] mt-0.5">
            {stats.latestTds !== null ? `${stats.latestTds} mg/L` : '—'}
          </div>
        </div>
      </div>

      <div className="ag-inset p-2 sm:p-3 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-56 sm:h-60 min-w-[440px] select-none"
          role="img"
          aria-label={`Conductivity and TDS chart for ${sourceName}`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38D9E6" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#38D9E6" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Y-axis gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const val = Math.round(maxVal * t);
            const y = yFor(val);
            return (
              <g key={t}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={y}
                  y2={y}
                  stroke="#1F3756"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#94A3B8] text-[10px] font-mono"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* WHO TDS taste reference lines */}
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={who600Y}
            y2={who600Y}
            stroke="#94A3B8"
            strokeOpacity="0.45"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text
            x={width - pad.right}
            y={who600Y - 4}
            textAnchor="end"
            className="fill-[#94A3B8] text-[9px] font-mono"
          >
            TDS 600 mg/L (WHO taste acceptable)
          </text>

          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={who1000Y}
            y2={who1000Y}
            stroke="#F59E0B"
            strokeOpacity="0.65"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text
            x={width - pad.right}
            y={who1000Y - 4}
            textAnchor="end"
            className="fill-[#F59E0B] text-[9px] font-mono"
          >
            TDS 1,000 mg/L (WHO unpalatable)
          </text>

          {/* Restrained EC area shading */}
          {ecAreaPoints && (
            <polygon points={ecAreaPoints} fill={`url(#${gradientId})`} />
          )}

          {/* EC line */}
          {ecPoints.length > 1 && (
            <polyline
              fill="none"
              stroke="#38D9E6"
              strokeWidth="2.25"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={ecPoints.join(' ')}
            />
          )}

          {/* TDS line */}
          {tdsPoints.length > 1 && (
            <polyline
              fill="none"
              stroke="#00C2B8"
              strokeWidth="2.25"
              strokeDasharray="5 3"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={tdsPoints.join(' ')}
            />
          )}

          {/* Active vertical guide */}
          <line
            x1={xFor(activeIdx)}
            x2={xFor(activeIdx)}
            y1={pad.top}
            y2={height - pad.bottom}
            stroke="#38D9E6"
            strokeOpacity="0.45"
            strokeWidth="1"
          />

          {/* Data points & X labels */}
          {ordered.map((m, i) => {
            const cx = xFor(i);
            const isSelected = activeIdx === i;
            return (
              <g key={m.id}>
                {m.ec !== null && (
                  <circle
                    cx={cx}
                    cy={yFor(m.ec)}
                    r={isSelected ? 5.5 : 4}
                    fill="#38D9E6"
                    stroke="#0B172A"
                    strokeWidth="1.5"
                  />
                )}
                {m.tds !== null && (
                  <circle
                    cx={cx}
                    cy={yFor(m.tds)}
                    r={isSelected ? 5.5 : 4}
                    fill="#00C2B8"
                    stroke="#0B172A"
                    strokeWidth="1.5"
                  />
                )}
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[10px] font-mono ${
                    isSelected ? 'fill-[#F1F5F9] font-semibold' : 'fill-[#94A3B8]'
                  }`}
                >
                  {m.measurementDate.slice(5)}
                </text>
                <rect
                  x={cx - 20}
                  y={pad.top}
                  width={40}
                  height={plotH + 16}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedIdx(i)}
                  onClick={() => setSelectedIdx(i)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {activeReading && (
        <div className="pt-1 flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 text-xs font-mono-tabular text-[#F1F5F9]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-[#94A3B8]">
              Selected Reading: <span className="text-[#F1F5F9]">{activeReading.measurementDate}</span>
            </span>
            <span>
              EC:{' '}
              <strong className="text-[#38D9E6] font-medium">
                {activeReading.ec !== null ? `${activeReading.ec} µS/cm` : '—'}
              </strong>
            </span>
            <span>
              TDS:{' '}
              <strong className="text-[#00C2B8] font-medium">
                {activeReading.tds !== null ? `${activeReading.tds} mg/L` : '—'}
              </strong>
            </span>
            <span>
              Cl⁻: {activeReading.chloride !== null ? `${activeReading.chloride} mg/L` : '—'}
            </span>
            {activeReading.temperature !== null && (
              <span className="text-[#94A3B8]">Temp: {activeReading.temperature} °C</span>
            )}
          </div>
          <span className="text-[#94A3B8]">
            {activeReading.origin === 'simulated' ? 'Simulated Demo' : 'Community'}
          </span>
        </div>
      )}
    </div>
  );
}
