import type { SourceWithLatest } from '../types';
import { RiskIndicator } from './RiskIndicator';

interface CoastalMapProps {
  sources: SourceWithLatest[];
  selectedSourceId: string | null;
  onSelectSource: (sourceId: string) => void;
}

const MIN_LAT = -4.45;
const MAX_LAT = -3.45;
const MIN_LNG = 39.35;
const MAX_LNG = 40.05;

function project(lat: number, lng: number) {
  const width = 560;
  const height = 420;
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * (width - 80) + 40;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * (height - 60) + 30;
  return { x, y };
}

const INDICATOR_COLORS: Record<SourceWithLatest['indicatorLevel'], string> = {
  low: '#22C55E',
  moderate: '#F59E0B',
  elevated: '#EF4444',
  unassessed: '#94A3B8',
};

export function CoastalMap({
  sources,
  selectedSourceId,
  onSelectSource,
}: CoastalMapProps) {
  const mappable = sources.filter((s) => s.approximateLocation !== null);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 ag-panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#F1F5F9]">
              Coastal Kenya Area-Grid Overview
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Coordinates are rounded to ~1.1 km resolution. Exact household locations are never exposed publicly.
            </p>
          </div>
        </div>

        <div className="ag-inset overflow-hidden">
          <svg
            viewBox="0 0 560 420"
            className="w-full h-auto block"
            role="img"
            aria-label="Coastal Kenya groundwater monitoring grid covering Kilifi, Mombasa, and Kwale"
          >
            {/* Coordinate gridlines */}
            {[-4.3, -4.1, -3.9, -3.7, -3.5].map((lat) => {
              const { y } = project(lat, MIN_LNG);
              return (
                <g key={lat}>
                  <line
                    x1="0"
                    x2="560"
                    y1={y}
                    y2={y}
                    stroke="#1F3756"
                    strokeOpacity="0.55"
                    strokeWidth="1"
                  />
                  <text
                    x="10"
                    y={y - 4}
                    className="fill-[#94A3B8] opacity-60 text-[9px] font-mono"
                  >
                    {lat.toFixed(1)}°
                  </text>
                </g>
              );
            })}

            {/* Simplified coastline & Indian Ocean shelf */}
            <path
              d="M 430 0 L 560 0 L 560 420 L 290 420 L 315 350 L 345 270 L 365 215 L 385 150 L 415 80 Z"
              fill="#12243A"
              stroke="#38D9E6"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
            <text
              x="445"
              y="265"
              className="fill-[#38D9E6] opacity-35 text-[11px] font-mono"
              transform="rotate(-70 445 265)"
            >
              INDIAN OCEAN
            </text>

            {/* County reference labels */}
            <text
              x={project(-3.63, 39.85).x - 75}
              y={project(-3.63, 39.85).y - 12}
              className="fill-[#94A3B8] text-[11px] font-semibold"
            >
              KILIFI COUNTY
            </text>
            <text
              x={project(-4.04, 39.67).x - 95}
              y={project(-4.04, 39.67).y - 6}
              className="fill-[#F1F5F9] text-[11px] font-semibold"
            >
              MOMBASA
            </text>
            <text
              x={project(-4.22, 39.56).x - 95}
              y={project(-4.22, 39.56).y + 18}
              className="fill-[#94A3B8] text-[11px] font-semibold"
            >
              KWALE COUNTY
            </text>

            {/* Area-grid source pins */}
            {mappable.map((src) => {
              const { x, y } = project(
                src.approximateLocation!.lat,
                src.approximateLocation!.lng
              );
              const isSelected = src.id === selectedSourceId;
              const fill = INDICATOR_COLORS[src.indicatorLevel];
              const isSim = src.origin === 'simulated';

              return (
                <g
                  key={src.id}
                  onClick={() => onSelectSource(src.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 18 : 13}
                    fill={fill}
                    fillOpacity={isSelected ? 0.22 : 0.1}
                    stroke={isSelected ? '#00C2B8' : fill}
                    strokeOpacity={isSelected ? 1 : 0.5}
                    strokeDasharray={isSim ? '3 2' : undefined}
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={5}
                    fill={fill}
                    stroke="#0B172A"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x + 12}
                    y={y + 4}
                    className="fill-[#F1F5F9] text-[10px] font-medium"
                  >
                    {src.area}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] inline-block" />
            Low indicator
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] inline-block" />
            Moderate indicator
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] inline-block" />
            High indicator
          </span>
          <span>· Dashed ring = Simulated Demo</span>
        </div>
      </div>

      <div className="lg:col-span-5 ag-panel p-5 space-y-3">
        <h3 className="text-base font-semibold text-[#F1F5F9]">
          Mapped Area Zones ({mappable.length})
        </h3>
        <p className="text-xs text-[#94A3B8]">
          Select a zone to inspect its historical readings and run a Gemini awareness check.
        </p>

        <div className="divide-y divide-[#1F3756]">
          {mappable.map((src) => {
            const isSelected = src.id === selectedSourceId;
            return (
              <button
                key={src.id}
                type="button"
                onClick={() => onSelectSource(src.id)}
                className={`w-full text-left py-3 px-3 rounded-md transition-colors ${
                  isSelected
                    ? 'bg-[#0B172A] border border-[#00C2B8]'
                    : 'hover:bg-[#172E49]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#F1F5F9] truncate">
                      {src.name}
                    </div>
                    <div className="text-xs text-[#94A3B8] mt-0.5">
                      {src.county} · {src.area} ·{' '}
                      <span
                        className={
                          src.origin === 'simulated'
                            ? 'text-[#94A3B8]'
                            : 'text-[#38D9E6]'
                        }
                      >
                        {src.origin === 'simulated' ? 'Simulated Demo' : 'Community'}
                      </span>
                    </div>
                  </div>
                  <RiskIndicator level={src.indicatorLevel} compact />
                </div>
                {src.approximateLocation && (
                  <div className="text-[11px] font-mono-tabular text-[#94A3B8] mt-1">
                    Grid: {src.approximateLocation.lat.toFixed(2)},{' '}
                    {src.approximateLocation.lng.toFixed(2)}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
