export type DataOrigin = 'simulated' | 'community';
export type SourceType = 'borehole' | 'shallow_well' | 'other';
export type County = 'Mombasa' | 'Kwale' | 'Kilifi' | 'Other Coastal';
export type MeasurementMethod = 'handheld_meter' | 'laboratory_report';

export interface ApproximateLocation {
  lat: number;
  lng: number;
  precisionNote: string;
}

export interface WaterSource {
  id: string;
  name: string;
  sourceType: SourceType;
  county: County;
  area: string;
  approximateLocation: ApproximateLocation | null;
  description: string;
  origin: DataOrigin;
  createdAt: string;
}

export interface WaterMeasurement {
  id: string;
  sourceId: string;
  ec: number | null; // µS/cm
  tds: number | null; // mg/L
  salinity: number | null; // ppt
  chloride: number | null; // mg/L
  temperature: number | null; // °C
  measurementDate: string; // YYYY-MM-DD
  measurementMethod: MeasurementMethod;
  notes: string;
  origin: DataOrigin;
  createdAt: string;
}

export interface SalinityAnalysis {
  riskIndicator: 'Low Indicator' | 'Moderate Indicator' | 'Elevated Indicator' | 'Insufficient Data';
  plainLanguageExplanation: string;
  measuredInformation: string[];
  possibleExplanations: string[];
  trendComparison: string;
  missingInformation: string[];
  uncertaintyStatement: string;
  recommendedNextTests: string[];
  professionalTestingAdvice: string;
  generatedAt: string;
  modelUsed: string;
  dataOriginAnalyzed: DataOrigin;
}

export interface DashboardSummary {
  community: {
    sourceCount: number;
    measurementCount: number;
    elevatedIndicatorCount: number;
  };
  simulated: {
    sourceCount: number;
    measurementCount: number;
    elevatedIndicatorCount: number;
  };
  recentMeasurements: Array<
    WaterMeasurement & {
      sourceName: string;
      county: County;
      area: string;
      sourceType: SourceType;
    }
  >;
  sourcesWithLatest: Array<
    WaterSource & {
      latestMeasurement: WaterMeasurement | null;
      previousMeasurement: WaterMeasurement | null;
      measurementCount: number;
      indicatorLevel: 'low' | 'moderate' | 'elevated' | 'unassessed';
    }
  >;
}
