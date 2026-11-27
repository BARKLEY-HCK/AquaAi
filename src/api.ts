import type {
  County,
  DashboardSummary,
  MeasurementMethod,
  SalinityAnalysis,
  SourceType,
  WaterMeasurement,
  WaterSource,
} from './types';

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detailMsg = Array.isArray(data.details)
      ? data.details.map((d: { message?: string }) => d.message).filter(Boolean).join(' ')
      : '';
    throw new Error(detailMsg || data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchDashboard(): Promise<DashboardSummary> {
  const res = await fetch('/api/dashboard');
  return handleJson<DashboardSummary>(res);
}

export async function fetchSourceDetail(
  sourceId: string
): Promise<{ source: WaterSource; measurements: WaterMeasurement[] }> {
  const res = await fetch(`/api/sources/${encodeURIComponent(sourceId)}`);
  return handleJson<{ source: WaterSource; measurements: WaterMeasurement[] }>(res);
}

export async function registerWaterSource(payload: {
  name: string;
  sourceType: SourceType;
  county: County;
  area: string;
  approximateLat?: number | null;
  approximateLng?: number | null;
  description?: string;
}): Promise<{ source: WaterSource }> {
  const res = await fetch('/api/sources', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<{ source: WaterSource }>(res);
}

export async function logMeasurement(
  sourceId: string,
  payload: {
    ec: number | null;
    tds: number | null;
    salinity: number | null;
    chloride: number | null;
    temperature: number | null;
    measurementDate: string;
    measurementMethod: MeasurementMethod;
    notes: string;
  }
): Promise<{ measurement: WaterMeasurement }> {
  const res = await fetch(`/api/sources/${encodeURIComponent(sourceId)}/measurements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<{ measurement: WaterMeasurement }>(res);
}

export async function requestSalinityAnalysis(
  sourceId: string,
  measurementId?: string
): Promise<{ analysis: SalinityAnalysis; targetMeasurementId: string }> {
  const res = await fetch('/api/analysis', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceId, measurementId }),
  });
  return handleJson<{ analysis: SalinityAnalysis; targetMeasurementId: string }>(res);
}
