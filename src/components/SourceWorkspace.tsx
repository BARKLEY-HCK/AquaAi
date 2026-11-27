import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Plus,
  Sparkles,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import type {
  MeasurementMethod,
  SalinityAnalysis,
  SourceWithLatest,
  WaterMeasurement,
  WaterSource,
} from '../types';
import {
  fetchSourceDetail,
  logMeasurement,
  requestSalinityAnalysis,
} from '../api';
import { TrendChart } from './TrendChart';
import { RiskIndicator, mapAnalysisRiskToKey } from './RiskIndicator';

interface SourceWorkspaceProps {
  sources: SourceWithLatest[];
  selectedSourceId: string | null;
  onSelectSource: (id: string) => void;
  onDataChanged: () => Promise<void>;
  onOpenRegister: () => void;
}

const SOURCE_TYPE_LABEL: Record<WaterSource['sourceType'], string> = {
  borehole: 'Borehole',
  shallow_well: 'Shallow Well',
  other: 'Other Source',
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatDelta(
  current: number | null,
  previous: number | null,
  unit: string
): string | null {
  if (current === null || previous === null) return null;
  const diff = Number((current - previous).toFixed(2));
  if (diff === 0) return `0 ${unit}`;
  return `${diff > 0 ? '+' : ''}${diff} ${unit}`;
}

export function SourceWorkspace({
  sources,
  selectedSourceId,
  onSelectSource,
  onDataChanged,
  onOpenRegister,
}: SourceWorkspaceProps) {
  const [originFilter, setOriginFilter] = useState<'all' | 'community' | 'simulated'>('all');
  const [countyFilter, setCountyFilter] = useState<string>('all');
  const [detailSource, setDetailSource] = useState<WaterSource | null>(null);
  const [measurements, setMeasurements] = useState<WaterMeasurement[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Log measurement form state
  const [showLogForm, setShowLogForm] = useState(false);
  const [ec, setEc] = useState('');
  const [tds, setTds] = useState('');
  const [salinity, setSalinity] = useState('');
  const [chloride, setChloride] = useState('');
  const [temperature, setTemperature] = useState('');
  const [measurementDate, setMeasurementDate] = useState(todayIso());
  const [measurementMethod, setMeasurementMethod] =
    useState<MeasurementMethod>('handheld_meter');
  const [notes, setNotes] = useState('');
  const [savingMeasurement, setSavingMeasurement] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Gemini AI analysis state
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SalinityAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const filteredSources = sources.filter((s) => {
    if (originFilter !== 'all' && s.origin !== originFilter) return false;
    if (countyFilter !== 'all' && s.county !== countyFilter) return false;
    return true;
  });

  const activeId =
    selectedSourceId && sources.some((s) => s.id === selectedSourceId)
      ? selectedSourceId
      : filteredSources[0]?.id ?? null;

  useEffect(() => {
    if (!activeId) {
      setDetailSource(null);
      setMeasurements([]);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    setDetailError(null);
    setAnalysis(null);
    setAnalysisError(null);

    fetchSourceDetail(activeId)
      .then((res) => {
        if (!cancelled) {
          setDetailSource(res.source);
          setMeasurements(res.measurements);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDetailError(err instanceof Error ? err.message : 'Unable to load source details.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeId]);

  async function handleSaveMeasurement(e: FormEvent) {
    e.preventDefault();
    if (!activeId) return;
    setFormError(null);

    const parseOpt = (val: string) => (val.trim() === '' ? null : Number(val));
    const ecVal = parseOpt(ec);
    const tdsVal = parseOpt(tds);
    const salVal = parseOpt(salinity);
    const clVal = parseOpt(chloride);
    const tempVal = parseOpt(temperature);

    if (ecVal === null && tdsVal === null && salVal === null && clVal === null) {
      setFormError(
        'Enter at least one water-quality reading (EC, TDS, Salinity, or Chloride). Missing values are never guessed.'
      );
      return;
    }

    setSavingMeasurement(true);
    try {
      await logMeasurement(activeId, {
        ec: ecVal,
        tds: tdsVal,
        salinity: salVal,
        chloride: clVal,
        temperature: tempVal,
        measurementDate,
        measurementMethod,
        notes: notes.trim(),
      });
      setEc('');
      setTds('');
      setSalinity('');
      setChloride('');
      setTemperature('');
      setNotes('');
      setShowLogForm(false);

      const updated = await fetchSourceDetail(activeId);
      setDetailSource(updated.source);
      setMeasurements(updated.measurements);
      await onDataChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save measurement.');
    } finally {
      setSavingMeasurement(false);
    }
  }

  async function handleAnalyze(measurementId?: string) {
    if (!activeId) return;
    setAnalyzingId(measurementId ?? 'latest');
    setAnalysisError(null);
    try {
      const res = await requestSalinityAnalysis(activeId, measurementId);
      setAnalysis(res.analysis);
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'Unable to generate Gemini analysis.'
      );
    } finally {
      setAnalyzingId(null);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left column: source directory */}
      <div className="lg:col-span-4 ag-panel p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#F1F5F9]">
            Water Sources ({filteredSources.length})
          </h2>
          <button
            type="button"
            onClick={onOpenRegister}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00C2B8] hover:text-[#38D9E6] whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Source
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-1 p-1 ag-inset">
            {(['all', 'community', 'simulated'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setOriginFilter(tab)}
                className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  originFilter === tab
                    ? 'bg-[#00C2B8] text-[#06202B] font-semibold'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {tab === 'all' ? 'All' : tab === 'community' ? 'Community' : 'Simulated'}
              </button>
            ))}
          </div>

          <select
            value={countyFilter}
            onChange={(e) => setCountyFilter(e.target.value)}
            aria-label="Filter by county"
            className="w-full ag-input px-3 py-2 text-xs"
          >
            <option value="all">All Coastal Counties</option>
            <option value="Mombasa">Mombasa</option>
            <option value="Kwale">Kwale</option>
            <option value="Kilifi">Kilifi</option>
            <option value="Other Coastal">Other Coastal</option>
          </select>
        </div>

        {filteredSources.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#94A3B8] space-y-3">
            <p>No water sources match the active filter.</p>
            <button
              type="button"
              onClick={onOpenRegister}
              className="ag-btn-primary px-3.5 py-2 text-xs"
            >
              Register First Community Source
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#1F3756] max-h-[540px] overflow-y-auto pr-1">
            {filteredSources.map((src) => {
              const isActive = src.id === activeId;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => onSelectSource(src.id)}
                  className={`w-full text-left py-3 px-3 rounded-md transition-colors ${
                    isActive
                      ? 'bg-[#0B172A] border border-[#00C2B8]'
                      : 'hover:bg-[#172E49]'
                  }`}
                >
                  <div className="text-sm font-medium text-[#F1F5F9] truncate">
                    {src.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#94A3B8] mt-1">
                    <span>{src.county}</span>
                    <span aria-hidden="true">·</span>
                    <span>{SOURCE_TYPE_LABEL[src.sourceType]}</span>
                    <span aria-hidden="true">·</span>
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
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#94A3B8] mt-1.5">
                    <span>
                      Latest EC:{' '}
                      <span className="text-[#38D9E6]">
                        {src.latestMeasurement?.ec !== null &&
                        src.latestMeasurement?.ec !== undefined
                          ? `${src.latestMeasurement.ec} µS/cm`
                          : '—'}
                      </span>
                    </span>
                    <span>{src.measurementCount} readings</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right column: detail, entry form, trend chart, history, Gemini analysis */}
      <div className="lg:col-span-8 space-y-6">
        {loadingDetail && (
          <div className="ag-panel p-6 text-sm text-[#94A3B8]">
            Loading source records...
          </div>
        )}

        {detailError && (
          <div className="border border-[#EF4444]/40 bg-[#EF4444]/10 rounded-lg p-4 text-sm text-[#F1F5F9]">
            <span className="text-[#EF4444] font-semibold">Error: </span>
            {detailError}
          </div>
        )}

        {!loadingDetail && detailSource && (
          <>
            {/* Source Header */}
            <div className="ag-panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] mb-1">
                    <span>{detailSource.county}</span>
                    <span aria-hidden="true">·</span>
                    <span>{detailSource.area}</span>
                    <span aria-hidden="true">·</span>
                    <span>{SOURCE_TYPE_LABEL[detailSource.sourceType]}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        detailSource.origin === 'simulated'
                          ? 'text-[#94A3B8] font-medium'
                          : 'text-[#38D9E6] font-medium'
                      }
                    >
                      {detailSource.origin === 'simulated'
                        ? 'Simulated Demonstration Source'
                        : 'Community Registered Source'}
                    </span>
                  </div>
                  <h2 className="text-xl font-semibold text-[#F1F5F9]">
                    {detailSource.name}
                  </h2>
                  {detailSource.description && (
                    <p className="text-sm text-[#94A3B8] mt-2 max-w-2xl">
                      {detailSource.description}
                    </p>
                  )}
                  {detailSource.approximateLocation && (
                    <p className="text-xs font-mono-tabular text-[#94A3B8] mt-2">
                      Area Grid: {detailSource.approximateLocation.lat.toFixed(2)},{' '}
                      {detailSource.approximateLocation.lng.toFixed(2)} —{' '}
                      {detailSource.approximateLocation.precisionNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowLogForm((v) => !v)}
                    className="ag-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#00C2B8]" />
                    {showLogForm ? 'Hide Measurement Form' : 'Record Measurement'}
                  </button>
                  <button
                    type="button"
                    disabled={measurements.length === 0 || analyzingId !== null}
                    onClick={() => handleAnalyze(measurements[0]?.id)}
                    className="ag-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs disabled:opacity-50 whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {analyzingId ? 'Analyzing with Gemini...' : 'Run Gemini Analysis'}
                  </button>
                </div>
              </div>

              {/* Measurement Entry Form */}
              {showLogForm && (
                <form
                  onSubmit={handleSaveMeasurement}
                  className="mt-5 pt-5 border-t border-[#1F3756] space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#F1F5F9]">
                      Log New Water-Quality Measurement
                    </h3>
                    <span className="text-xs text-[#94A3B8]">
                      Leave unmeasured fields blank — AquaGuard AI never guesses or auto-converts units.
                    </span>
                  </div>

                  {formError && (
                    <div className="border border-[#EF4444]/40 bg-[#EF4444]/10 text-[#F1F5F9] text-xs rounded-md px-3 py-2.5">
                      <span className="text-[#EF4444] font-semibold">Validation: </span>
                      {formError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        EC (µS/cm)
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max="100000"
                        value={ec}
                        onChange={(e) => setEc(e.target.value)}
                        placeholder="e.g. 1250"
                        className="w-full ag-input px-2.5 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        TDS (mg/L)
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max="60000"
                        value={tds}
                        onChange={(e) => setTds(e.target.value)}
                        placeholder="e.g. 810"
                        className="w-full ag-input px-2.5 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        Salinity (ppt)
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max="60"
                        value={salinity}
                        onChange={(e) => setSalinity(e.target.value)}
                        placeholder="e.g. 0.6"
                        className="w-full ag-input px-2.5 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        Chloride (mg/L)
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        max="35000"
                        value={chloride}
                        onChange={(e) => setChloride(e.target.value)}
                        placeholder="e.g. 210"
                        className="w-full ag-input px-2.5 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        Temp (°C)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="50"
                        value={temperature}
                        onChange={(e) => setTemperature(e.target.value)}
                        placeholder="e.g. 28.2"
                        className="w-full ag-input px-2.5 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        Measurement Date
                      </label>
                      <input
                        type="date"
                        required
                        max={todayIso()}
                        value={measurementDate}
                        onChange={(e) => setMeasurementDate(e.target.value)}
                        className="w-full ag-input px-3 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        Measurement Method
                      </label>
                      <select
                        value={measurementMethod}
                        onChange={(e) =>
                          setMeasurementMethod(e.target.value as MeasurementMethod)
                        }
                        className="w-full ag-input px-3 py-2 text-sm"
                      >
                        <option value="handheld_meter">Handheld Meter</option>
                        <option value="laboratory_report">Laboratory Report</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1">
                      Field Notes (Optional — e.g. tidal state, pumping duration)
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Sampled at high tide after 2 hours of pumping"
                      className="w-full ag-input px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowLogForm(false)}
                      className="px-3 py-2 text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingMeasurement}
                      className="ag-btn-primary px-4 py-2 text-xs disabled:opacity-50"
                    >
                      {savingMeasurement ? 'Saving Reading...' : 'Save Measurement'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Gemini AI Analysis Panel */}
            {(analysis || analysisError || analyzingId) && (
              <div className="ag-panel p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1F3756]">
                  <div>
                    <h3 className="text-base font-semibold text-[#F1F5F9]">
                      Gemini Salinity Risk-Awareness Assessment
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      Informational interpretation only — not a drinking-water safety certification or lab report.
                    </p>
                  </div>
                  {analysis && (
                    <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-tabular">
                      <RiskIndicator
                        level={mapAnalysisRiskToKey(analysis.riskIndicator)}
                        customLabel={analysis.riskIndicator}
                      />
                      <span className="text-[#94A3B8]">
                        {analysis.dataOriginAnalyzed === 'simulated'
                          ? 'Simulated Record'
                          : 'Community Record'}
                      </span>
                    </div>
                  )}
                </div>

                {analyzingId && (
                  <p className="text-sm text-[#38D9E6]">
                    Generating structured salinity interpretation with Gemini...
                  </p>
                )}

                {analysisError && (
                  <div className="border border-[#EF4444]/40 bg-[#EF4444]/10 rounded-md p-3.5 text-xs text-[#F1F5F9] flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                    <span>{analysisError}</span>
                  </div>
                )}

                {analysis && !analyzingId && (
                  <div className="space-y-4 text-sm">
                    <p className="text-[#F1F5F9] leading-relaxed">
                      {analysis.plainLanguageExplanation}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div className="ag-inset p-4 space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#38D9E6]">
                          Measured Information
                        </h4>
                        <ul className="space-y-1.5 text-xs text-[#F1F5F9] list-disc pl-4">
                          {analysis.measuredInformation.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="ag-inset p-4 space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#00C2B8]">
                          Possible Explanations
                        </h4>
                        <ul className="space-y-1.5 text-xs text-[#F1F5F9] list-disc pl-4">
                          {analysis.possibleExplanations.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="ag-inset p-4 space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#38D9E6]">
                          Trend Comparison
                        </h4>
                        <p className="text-xs text-[#F1F5F9] leading-relaxed">
                          {analysis.trendComparison}
                        </p>
                      </div>

                      <div className="ag-inset p-4 space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                          Missing Information & Gaps
                        </h4>
                        <ul className="space-y-1.5 text-xs text-[#F1F5F9] list-disc pl-4">
                          {analysis.missingInformation.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="ag-inset p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F1F5F9]">
                        <HelpCircle className="w-3.5 h-3.5 text-[#38D9E6]" />
                        Uncertainty Statement
                      </div>
                      <p className="text-xs text-[#94A3B8] leading-relaxed">
                        {analysis.uncertaintyStatement}
                      </p>
                    </div>

                    <div className="ag-inset p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#00C2B8]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Recommended Follow-Up Tests
                      </div>
                      <ul className="space-y-1.5 text-xs text-[#F1F5F9] list-disc pl-4">
                        {analysis.recommendedNextTests.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                      <p className="text-xs text-[#94A3B8] pt-2 border-t border-[#1F3756]">
                        {analysis.professionalTestingAdvice}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Trend Chart */}
            <TrendChart
              measurements={measurements}
              sourceName={detailSource.name}
              origin={detailSource.origin}
            />

            {/* Measurement History Table */}
            <div className="ag-panel p-5">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h3 className="text-base font-semibold text-[#F1F5F9]">
                  Measurement History ({measurements.length})
                </h3>
                <span className="text-xs text-[#94A3B8]">
                  Sorted newest first
                </span>
              </div>

              {measurements.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#94A3B8] space-y-3">
                  <p>No measurements recorded for this water source yet.</p>
                  <button
                    type="button"
                    onClick={() => setShowLogForm(true)}
                    className="ag-btn-primary px-3.5 py-2 text-xs"
                  >
                    Record First Measurement
                  </button>
                </div>
              ) : (
                <>
                  {/* Mobile stacked cards */}
                  <div className="md:hidden divide-y divide-[#1F3756]">
                    {measurements.map((m, idx) => {
                      const prev = measurements[idx + 1] ?? null;
                      const ecDelta = formatDelta(m.ec, prev?.ec ?? null, '');
                      return (
                        <div key={m.id} className="py-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono-tabular font-medium text-[#F1F5F9]">
                              {m.measurementDate}
                            </span>
                            <span className="text-[#94A3B8]">
                              {m.measurementMethod === 'laboratory_report'
                                ? 'Lab Report'
                                : 'Handheld Meter'}{' '}
                              ·{' '}
                              <span
                                className={
                                  m.origin === 'simulated'
                                    ? 'text-[#94A3B8]'
                                    : 'text-[#38D9E6]'
                                }
                              >
                                {m.origin === 'simulated' ? 'Simulated Demo' : 'Community'}
                              </span>
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs font-mono-tabular">
                            <div>
                              <span className="text-[#94A3B8]">EC: </span>
                              <span className="text-[#38D9E6]">
                                {m.ec !== null ? `${m.ec} µS/cm` : '—'}
                              </span>
                              {ecDelta && (
                                <span className="text-[11px] text-[#94A3B8] ml-1">
                                  (Δ {ecDelta})
                                </span>
                              )}
                            </div>
                            <div>
                              <span className="text-[#94A3B8]">TDS: </span>
                              <span className="text-[#F1F5F9]">
                                {m.tds !== null ? `${m.tds} mg/L` : '—'}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#94A3B8]">Cl⁻: </span>
                              <span className="text-[#F1F5F9]">
                                {m.chloride !== null ? `${m.chloride} mg/L` : '—'}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#94A3B8]">Temp: </span>
                              <span className="text-[#94A3B8]">
                                {m.temperature !== null ? `${m.temperature} °C` : '—'}
                              </span>
                            </div>
                          </div>

                          {m.notes && (
                            <p className="text-xs text-[#94A3B8]">{m.notes}</p>
                          )}

                          <div className="pt-1">
                            <button
                              type="button"
                              disabled={analyzingId !== null}
                              onClick={() => handleAnalyze(m.id)}
                              className="text-xs font-semibold text-[#00C2B8] hover:text-[#38D9E6] disabled:opacity-50 py-1"
                            >
                              Run Gemini Analysis →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#1F3756] text-[#94A3B8]">
                          <th className="py-2.5 pr-3 font-medium">Date</th>
                          <th className="py-2.5 px-3 font-medium text-right">EC (µS/cm)</th>
                          <th className="py-2.5 px-3 font-medium text-right">TDS (mg/L)</th>
                          <th className="py-2.5 px-3 font-medium text-right">Cl⁻ (mg/L)</th>
                          <th className="py-2.5 px-3 font-medium text-right">Temp (°C)</th>
                          <th className="py-2.5 px-3 font-medium">Method & Origin</th>
                          <th className="py-2.5 pl-3 font-medium text-right">AI Check</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1F3756]">
                        {measurements.map((m, idx) => {
                          const prev = measurements[idx + 1] ?? null;
                          const ecDelta = formatDelta(m.ec, prev?.ec ?? null, '');
                          return (
                            <tr key={m.id} className="hover:bg-[#172E49] transition-colors">
                              <td className="py-3 pr-3 font-mono-tabular text-[#F1F5F9] whitespace-nowrap">
                                {m.measurementDate}
                              </td>
                              <td className="py-3 px-3 font-mono-tabular text-right text-[#38D9E6] whitespace-nowrap">
                                {m.ec !== null ? m.ec : '—'}
                                {ecDelta && (
                                  <span className="block text-[10px] text-[#94A3B8]">
                                    Δ {ecDelta}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 font-mono-tabular text-right text-[#F1F5F9] whitespace-nowrap">
                                {m.tds !== null ? m.tds : '—'}
                              </td>
                              <td className="py-3 px-3 font-mono-tabular text-right text-[#F1F5F9] whitespace-nowrap">
                                {m.chloride !== null ? m.chloride : '—'}
                              </td>
                              <td className="py-3 px-3 font-mono-tabular text-right text-[#94A3B8] whitespace-nowrap">
                                {m.temperature !== null ? m.temperature : '—'}
                              </td>
                              <td className="py-3 px-3 text-[#F1F5F9]">
                                <div>
                                  {m.measurementMethod === 'laboratory_report'
                                    ? 'Lab Report'
                                    : 'Handheld Meter'}{' '}
                                  ·{' '}
                                  <span
                                    className={
                                      m.origin === 'simulated'
                                        ? 'text-[#94A3B8]'
                                        : 'text-[#38D9E6]'
                                    }
                                  >
                                    {m.origin === 'simulated' ? 'Simulated Demo' : 'Community'}
                                  </span>
                                </div>
                                {m.notes && (
                                  <div className="text-[11px] text-[#94A3B8] mt-0.5 max-w-xs truncate">
                                    {m.notes}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 pl-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  disabled={analyzingId !== null}
                                  onClick={() => handleAnalyze(m.id)}
                                  className="text-xs font-semibold text-[#00C2B8] hover:text-[#38D9E6] disabled:opacity-50"
                                >
                                  Analyze
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
