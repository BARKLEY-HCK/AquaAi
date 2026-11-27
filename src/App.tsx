import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { DashboardSummary, WaterMeasurement } from './types';
import { fetchDashboard, fetchSourceDetail } from './api';
import { SourceWorkspace } from './components/SourceWorkspace';
import { CoastalMap } from './components/CoastalMap';
import { SafetyGuide } from './components/SafetyGuide';
import { RegisterSourceModal } from './components/RegisterSourceModal';
import { RiskIndicator } from './components/RiskIndicator';
import { TrendChart } from './components/TrendChart';

type NavTab = 'overview' | 'sources' | 'map' | 'guide';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [sourceQuery, setSourceQuery] = useState('');

  // Overview EC/TDS trend chart source selector & measurements
  const [trendSourceId, setTrendSourceId] = useState<string | null>(null);
  const [trendMeasurements, setTrendMeasurements] = useState<WaterMeasurement[]>([]);
  const [loadingTrend, setLoadingTrend] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchDashboard();
      setDashboard(data);
      setSelectedSourceId((prev) =>
        prev && data.sourcesWithLatest.some((s) => s.id === prev)
          ? prev
          : data.sourcesWithLatest[0]?.id ?? null
      );
      setTrendSourceId((prev) => {
        if (prev && data.sourcesWithLatest.some((s) => s.id === prev)) return prev;
        const communityWithData = data.sourcesWithLatest.find(
          (s) => s.origin === 'community' && s.measurementCount > 0
        );
        const anyWithData = data.sourcesWithLatest.find(
          (s) => s.measurementCount > 0
        );
        return (
          communityWithData?.id ??
          anyWithData?.id ??
          data.sourcesWithLatest[0]?.id ??
          null
        );
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load AquaGuard AI dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!trendSourceId) {
      setTrendMeasurements([]);
      return;
    }
    let cancelled = false;
    setLoadingTrend(true);
    fetchSourceDetail(trendSourceId)
      .then((res) => {
        if (!cancelled) {
          setTrendMeasurements(res.measurements);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTrendMeasurements([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTrend(false);
      });
    return () => {
      cancelled = true;
    };
  }, [trendSourceId, dashboard]);

  function openSourceInWorkspace(sourceId: string) {
    setSelectedSourceId(sourceId);
    setActiveTab('sources');
  }

  const riskBreakdown = useMemo(() => {
    const counts = { low: 0, moderate: 0, elevated: 0, unassessed: 0 };
    if (!dashboard) return counts;
    for (const s of dashboard.sourcesWithLatest) {
      counts[s.indicatorLevel] += 1;
    }
    return counts;
  }, [dashboard]);

  const trendSource = useMemo(() => {
    if (!dashboard || !trendSourceId) return null;
    return dashboard.sourcesWithLatest.find((s) => s.id === trendSourceId) ?? null;
  }, [dashboard, trendSourceId]);

  const sourcesWithData = useMemo(() => {
    if (!dashboard) return [];
    return dashboard.sourcesWithLatest.filter((s) => s.measurementCount > 0);
  }, [dashboard]);

  return (
    <div className="min-h-screen bg-[#0B172A] text-[#F1F5F9] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-[#1F3756] bg-[#0B172A] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
            }}
            className="text-lg font-bold tracking-tight text-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            AquaGuard <span className="text-[#00C2B8]">AI</span>
          </a>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#94A3B8]"
            aria-label="Primary navigation"
          >
            {(
              [
                ['overview', 'Overview'],
                ['sources', 'Sources'],
                ['map', 'Coastal Map'],
                ['guide', 'Safety Guide'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`whitespace-nowrap shrink-0 transition-colors pb-1 border-b-2 ${
                  activeTab === key
                    ? 'text-[#00C2B8] border-[#00C2B8]'
                    : 'border-transparent hover:text-[#F1F5F9]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setRegisterOpen(true)}
              className="ag-btn-primary inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Register Source
            </button>
          </div>
        </div>

        {/* Mobile navigation strip */}
        <div className="md:hidden border-t border-[#1F3756] px-4 py-2 flex items-center gap-5 overflow-x-auto text-xs font-medium">
          {(
            [
              ['overview', 'Overview'],
              ['sources', 'Sources'],
              ['map', 'Coastal Map'],
              ['guide', 'Safety Guide'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`whitespace-nowrap shrink-0 py-1.5 px-1 ${
                activeTab === key
                  ? 'text-[#00C2B8] font-semibold border-b-2 border-[#00C2B8]'
                  : 'text-[#94A3B8]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {error && (
          <div className="border border-[#EF4444]/40 bg-[#EF4444]/10 rounded-lg p-4 text-sm text-[#F1F5F9] flex items-center justify-between gap-4">
            <span>
              <strong className="text-[#EF4444] font-semibold">Alert: </strong>
              {error}
            </span>
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="ag-btn-secondary px-3 py-1.5 text-xs whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        )}

        {loading && !dashboard && (
          <div className="ag-panel p-8 text-sm text-[#94A3B8]">
            Loading coastal groundwater monitoring data...
          </div>
        )}

        {dashboard && activeTab === 'overview' && (
          <div className="space-y-6 sm:space-y-8">
            {/* Hero / Intro row */}
            <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#1F3756]">
              <div className="max-w-2xl space-y-2">
                <p className="text-xs text-[#00C2B8] font-semibold tracking-wide">
                  Coastal Kenya Groundwater Monitoring · Mombasa · Kwale · Kilifi
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#F1F5F9] text-balance leading-tight">
                  Freshwater Salinity & Intrusion Risk Awareness
                </h1>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Track electrical conductivity, TDS, and chloride trends across community boreholes and shallow wells. Simulated demonstration datasets are strictly separated from community records.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('sources')}
                  className="ag-btn-secondary px-4 py-2.5 text-xs whitespace-nowrap"
                >
                  Open Source Workspace
                </button>
              </div>
            </section>

            {/* Polished Separated Community vs Simulated KPI Grid */}
            <section className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                <div className="ag-panel p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-[#F1F5F9]">
                        Community-Entered Monitoring
                      </h2>
                      <p className="text-xs text-[#94A3B8] mt-0.5">
                        Verified field entries registered by users
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#38D9E6] whitespace-nowrap">
                      Live Records
                    </span>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-[#1F3756] pt-2 border-t border-[#1F3756]">
                    <div className="pr-3">
                      <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                        Sources
                      </div>
                      <div className="text-2xl sm:text-3xl font-semibold font-mono-tabular text-[#F1F5F9] mt-1">
                        {dashboard.community.sourceCount}
                      </div>
                    </div>
                    <div className="px-3 sm:px-4">
                      <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                        Readings
                      </div>
                      <div className="text-2xl sm:text-3xl font-semibold font-mono-tabular text-[#38D9E6] mt-1">
                        {dashboard.community.measurementCount}
                      </div>
                    </div>
                    <div className="pl-3 sm:pl-4">
                      <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                        High Risk
                      </div>
                      <div
                        className="text-2xl sm:text-3xl font-semibold font-mono-tabular mt-1"
                        style={{
                          color:
                            dashboard.community.elevatedIndicatorCount > 0
                              ? '#EF4444'
                              : '#22C55E',
                        }}
                      >
                        {dashboard.community.elevatedIndicatorCount}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="ag-panel p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-[#F1F5F9]">
                        Simulated Demonstration Baseline
                      </h2>
                      <p className="text-xs text-[#94A3B8] mt-0.5">
                        Coastal reference baseline — excluded from real stats
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#94A3B8] whitespace-nowrap">
                      Demo Data
                    </span>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-[#1F3756] pt-2 border-t border-[#1F3756]">
                    <div className="pr-3">
                      <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                        Sources
                      </div>
                      <div className="text-2xl sm:text-3xl font-semibold font-mono-tabular text-[#F1F5F9] mt-1">
                        {dashboard.simulated.sourceCount}
                      </div>
                    </div>
                    <div className="px-3 sm:px-4">
                      <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                        Readings
                      </div>
                      <div className="text-2xl sm:text-3xl font-semibold font-mono-tabular text-[#38D9E6] mt-1">
                        {dashboard.simulated.measurementCount}
                      </div>
                    </div>
                    <div className="pl-3 sm:pl-4">
                      <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                        High Risk
                      </div>
                      <div
                        className="text-2xl sm:text-3xl font-semibold font-mono-tabular mt-1"
                        style={{
                          color:
                            dashboard.simulated.elevatedIndicatorCount > 0
                              ? '#EF4444'
                              : '#22C55E',
                        }}
                      >
                        {dashboard.simulated.elevatedIndicatorCount}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Accessible Risk Distribution Strip */}
              <div className="ag-panel px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#94A3B8]">
                  Current Indicator Distribution ({dashboard.sourcesWithLatest.length} total sources)
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <RiskIndicator level="low" customLabel={`Low: ${riskBreakdown.low}`} />
                  <RiskIndicator
                    level="moderate"
                    customLabel={`Moderate: ${riskBreakdown.moderate}`}
                  />
                  <RiskIndicator
                    level="elevated"
                    customLabel={`High: ${riskBreakdown.elevated}`}
                  />
                  {riskBreakdown.unassessed > 0 && (
                    <RiskIndicator
                      level="unassessed"
                      customLabel={`No Readings: ${riskBreakdown.unassessed}`}
                    />
                  )}
                </div>
              </div>
            </section>

            {/* Overview EC/TDS Trend Visualization */}
            {sourcesWithData.length > 0 && (
              <section className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#F1F5F9]">
                      Salinity Trend Explorer
                    </h2>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      Inspect conductivity (EC) and dissolved solids (TDS) trajectories across recorded boreholes and wells.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 w-full sm:w-auto">
                    <select
                      value={trendSourceId ?? ''}
                      onChange={(e) => setTrendSourceId(e.target.value)}
                      aria-label="Select water source for trend chart"
                      className="w-full sm:w-72 ag-input px-3 py-2 text-xs"
                    >
                      {sourcesWithData.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.county})
                        </option>
                      ))}
                    </select>
                    {trendSource && (
                      <button
                        type="button"
                        onClick={() => openSourceInWorkspace(trendSource.id)}
                        className="ag-btn-secondary px-3 py-2 text-xs whitespace-nowrap shrink-0"
                      >
                        Analyze
                      </button>
                    )}
                  </div>
                </div>

                {loadingTrend ? (
                  <div className="ag-panel p-6 text-sm text-[#94A3B8]">
                    Loading trajectory measurements...
                  </div>
                ) : (
                  trendSource && (
                    <TrendChart
                      measurements={trendMeasurements}
                      sourceName={trendSource.name}
                      origin={trendSource.origin}
                    />
                  )
                )}
              </section>
            )}

            {/* Registered Sources Overview Table + Mobile Cards */}
            <section className="ag-panel p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#F1F5F9]">
                    Monitored Sources & Latest Salinity Indicators
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Indicators reflect TDS taste thresholds and secondary chloride references — never drinking-water certification.
                  </p>
                </div>
                <div className="relative w-full sm:w-72 shrink-0">
                  <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={sourceQuery}
                    onChange={(e) => setSourceQuery(e.target.value)}
                    placeholder="Filter by name, area, or county..."
                    aria-label="Filter monitored sources by name, area, or county"
                    className="w-full ag-input pl-8 pr-8 py-2 text-xs"
                  />
                  {sourceQuery && (
                    <button
                      type="button"
                      onClick={() => setSourceQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {(() => {
                const q = sourceQuery.trim().toLowerCase();
                const filtered = q
                  ? dashboard.sourcesWithLatest.filter(
                      (src) =>
                        src.name.toLowerCase().includes(q) ||
                        src.area.toLowerCase().includes(q) ||
                        src.county.toLowerCase().includes(q)
                    )
                  : dashboard.sourcesWithLatest;

                if (filtered.length === 0) {
                  return (
                    <div className="py-6 text-center text-xs text-[#94A3B8]">
                      No monitored sources match &ldquo;{sourceQuery.trim()}&rdquo;.{' '}
                      <button
                        type="button"
                        onClick={() => setSourceQuery('')}
                        className="text-[#00C2B8] hover:text-[#38D9E6] font-semibold"
                      >
                        Clear filter
                      </button>
                    </div>
                  );
                }

                return (
                  <>
                    {/* Mobile stacked cards */}
                    <div className="md:hidden divide-y divide-[#1F3756]">
                      {filtered.map((src) => (
                        <div key={src.id} className="py-3.5 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-[#F1F5F9]">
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

                          <div className="flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-4 font-mono-tabular">
                              <span className="text-[#38D9E6]">
                                EC:{' '}
                                {src.latestMeasurement?.ec !== null &&
                                src.latestMeasurement?.ec !== undefined
                                  ? `${src.latestMeasurement.ec} µS/cm`
                                  : '—'}
                              </span>
                              <span className="text-[#F1F5F9]">
                                TDS:{' '}
                                {src.latestMeasurement?.tds !== null &&
                                src.latestMeasurement?.tds !== undefined
                                  ? `${src.latestMeasurement.tds} mg/L`
                                  : '—'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => openSourceInWorkspace(src.id)}
                              className="text-[#00C2B8] hover:text-[#38D9E6] font-semibold whitespace-nowrap py-1"
                            >
                              Inspect →
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#1F3756] text-[#94A3B8]">
                            <th className="py-2.5 pr-3 font-medium">Source & Area</th>
                            <th className="py-2.5 px-3 font-medium">Origin</th>
                            <th className="py-2.5 px-3 font-medium text-right">Latest EC</th>
                            <th className="py-2.5 px-3 font-medium text-right">Latest TDS</th>
                            <th className="py-2.5 px-3 font-medium">Risk Indicator</th>
                            <th className="py-2.5 pl-3 font-medium text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1F3756]">
                          {filtered.map((src) => (
                            <tr key={src.id} className="hover:bg-[#172E49] transition-colors">
                              <td className="py-3.5 pr-3">
                                <div className="font-medium text-[#F1F5F9]">
                                  {src.name}
                                </div>
                                <div className="text-[#94A3B8] mt-0.5">
                                  {src.county} · {src.area}
                                </div>
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <span
                                  className={
                                    src.origin === 'simulated'
                                      ? 'text-[#94A3B8]'
                                      : 'text-[#38D9E6]'
                                  }
                                >
                                  {src.origin === 'simulated' ? 'Simulated Demo' : 'Community'}
                                </span>
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono-tabular text-[#38D9E6] whitespace-nowrap">
                                {src.latestMeasurement?.ec !== null &&
                                src.latestMeasurement?.ec !== undefined
                                  ? `${src.latestMeasurement.ec} µS/cm`
                                  : '—'}
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono-tabular text-[#F1F5F9] whitespace-nowrap">
                                {src.latestMeasurement?.tds !== null &&
                                src.latestMeasurement?.tds !== undefined
                                  ? `${src.latestMeasurement.tds} mg/L`
                                  : '—'}
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <RiskIndicator level={src.indicatorLevel} />
                              </td>
                              <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => openSourceInWorkspace(src.id)}
                                  className="text-[#00C2B8] hover:text-[#38D9E6] font-semibold"
                                >
                                  Inspect & Analyze
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                );
              })()}
            </section>

            {/* Recent Measurements Feed */}
            <section className="ag-panel p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#F1F5F9]">
                  Recent Measurements
                </h2>
                <span className="text-xs text-[#94A3B8]">
                  Tap a row to open source history
                </span>
              </div>

              {/* Mobile list */}
              <div className="md:hidden divide-y divide-[#1F3756]">
                {dashboard.recentMeasurements.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => openSourceInWorkspace(m.sourceId)}
                    className="w-full text-left py-3 space-y-1.5 hover:bg-[#172E49] rounded px-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono-tabular text-[#94A3B8]">
                        {m.measurementDate}
                      </span>
                      <span
                        className={
                          m.origin === 'simulated' ? 'text-[#94A3B8]' : 'text-[#38D9E6]'
                        }
                      >
                        {m.origin === 'simulated' ? 'Simulated Demo' : 'Community'}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-[#F1F5F9]">
                      {m.sourceName}{' '}
                      <span className="text-xs font-normal text-[#94A3B8]">
                        · {m.county}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono-tabular">
                      <span className="text-[#38D9E6]">
                        EC: {m.ec !== null ? `${m.ec} µS/cm` : '—'}
                      </span>
                      <span className="text-[#F1F5F9]">
                        TDS: {m.tds !== null ? `${m.tds} mg/L` : '—'}
                      </span>
                      <span className="text-[#94A3B8]">
                        Cl⁻: {m.chloride !== null ? `${m.chloride} mg/L` : '—'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#1F3756] text-[#94A3B8]">
                      <th className="py-2.5 pr-3 font-medium">Date</th>
                      <th className="py-2.5 px-3 font-medium">Source</th>
                      <th className="py-2.5 px-3 font-medium">Origin</th>
                      <th className="py-2.5 px-3 font-medium text-right">EC (µS/cm)</th>
                      <th className="py-2.5 px-3 font-medium text-right">TDS (mg/L)</th>
                      <th className="py-2.5 pl-3 font-medium text-right">Cl⁻ (mg/L)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F3756]">
                    {dashboard.recentMeasurements.map((m) => (
                      <tr
                        key={m.id}
                        onClick={() => openSourceInWorkspace(m.sourceId)}
                        className="hover:bg-[#172E49] cursor-pointer transition-colors"
                      >
                        <td className="py-3 pr-3 font-mono-tabular text-[#94A3B8] whitespace-nowrap">
                          {m.measurementDate}
                        </td>
                        <td className="py-3 px-3 text-[#F1F5F9]">
                          {m.sourceName}{' '}
                          <span className="text-[#94A3B8]">· {m.county}</span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={
                              m.origin === 'simulated'
                                ? 'text-[#94A3B8]'
                                : 'text-[#38D9E6]'
                            }
                          >
                            {m.origin === 'simulated' ? 'Simulated Demo' : 'Community'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono-tabular text-[#38D9E6]">
                          {m.ec !== null ? m.ec : '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-tabular text-[#F1F5F9]">
                          {m.tds !== null ? m.tds : '—'}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono-tabular text-[#F1F5F9]">
                          {m.chloride !== null ? m.chloride : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {dashboard && activeTab === 'sources' && (
          <SourceWorkspace
            sources={dashboard.sourcesWithLatest}
            selectedSourceId={selectedSourceId}
            onSelectSource={setSelectedSourceId}
            onDataChanged={loadDashboard}
            onOpenRegister={() => setRegisterOpen(true)}
          />
        )}

        {dashboard && activeTab === 'map' && (
          <CoastalMap
            sources={dashboard.sourcesWithLatest}
            selectedSourceId={selectedSourceId}
            onSelectSource={(id) => openSourceInWorkspace(id)}
          />
        )}

        {activeTab === 'guide' && <SafetyGuide />}
      </main>

      <footer className="border-t border-[#1F3756] py-5 px-4 sm:px-6 text-xs text-[#94A3B8]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            AquaGuard AI · Monitoring & Risk-Awareness Tool (Not a Laboratory or Potability Certification)
          </span>
          <span>Coastal Kenya Prototype</span>
        </div>
      </footer>

      <RegisterSourceModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onCreated={(src) => {
          setSelectedSourceId(src.id);
          setActiveTab('sources');
          void loadDashboard();
        }}
      />
    </div>
  );
}
