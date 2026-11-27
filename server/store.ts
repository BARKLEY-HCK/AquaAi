import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  DashboardSummary,
  WaterMeasurement,
  WaterSource,
} from './types.ts';

interface DatabaseSchema {
  sources: WaterSource[];
  measurements: WaterMeasurement[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'aquaguard-db.json');

function createSimulatedSeed(): DatabaseSchema {
  const sources: WaterSource[] = [
    {
      id: 'sim-mombasa-nyali',
      name: 'Nyali Community Borehole (Simulated Demo)',
      sourceType: 'borehole',
      county: 'Mombasa',
      area: 'Nyali North Coast',
      approximateLocation: {
        lat: -4.03,
        lng: 39.71,
        precisionNote: 'Area-level grid (~1.1 km) for household privacy',
      },
      description:
        'Simulated demonstration record representing a north-coast Mombasa coral-limestone borehole subject to seasonal abstraction pressure.',
      origin: 'simulated',
      createdAt: '2026-08-15T08:00:00.000Z',
    },
    {
      id: 'sim-mombasa-likoni',
      name: 'Likoni South Aquifer Well (Simulated Demo)',
      sourceType: 'borehole',
      county: 'Mombasa',
      area: 'Likoni Corridor',
      approximateLocation: {
        lat: -4.09,
        lng: 39.66,
        precisionNote: 'Area-level grid (~1.1 km) for household privacy',
      },
      description:
        'Simulated demonstration record illustrating elevated dissolved solids toward southern Mombasa coastal zones.',
      origin: 'simulated',
      createdAt: '2026-08-20T08:00:00.000Z',
    },
    {
      id: 'sim-kwale-mwabungo',
      name: 'Mwabungo-Waa Monitoring Borehole (Simulated Demo)',
      sourceType: 'borehole',
      county: 'Kwale',
      area: 'Mwabungo-Waa (~3.5 km inland)',
      approximateLocation: {
        lat: -4.22,
        lng: 39.56,
        precisionNote: 'Area-level grid (~1.1 km) for household privacy',
      },
      description:
        'Simulated demonstration record reflecting historical Kwale saltwater-tongue awareness during spring high-tide cycles.',
      origin: 'simulated',
      createdAt: '2026-09-01T08:00:00.000Z',
    },
    {
      id: 'sim-kilifi-shallow',
      name: 'Kilifi Peri-Urban Shallow Well (Simulated Demo)',
      sourceType: 'shallow_well',
      county: 'Kilifi',
      area: 'Kilifi Creek Margin',
      approximateLocation: {
        lat: -3.63,
        lng: 39.85,
        precisionNote: 'Area-level grid (~1.1 km) for household privacy',
      },
      description:
        'Simulated demonstration record tracking salinity indicators separately from microbial (E. coli) risks highlighted in Kilifi studies.',
      origin: 'simulated',
      createdAt: '2026-09-10T08:00:00.000Z',
    },
  ];

  const measurements: WaterMeasurement[] = [
    // Mombasa Nyali (gradual moderate rise)
    {
      id: 'sim-m-1',
      sourceId: 'sim-mombasa-nyali',
      ec: 820,
      tds: 525,
      salinity: 0.4,
      chloride: 118,
      temperature: 27.4,
      measurementDate: '2026-09-05',
      measurementMethod: 'handheld_meter',
      notes: 'Simulated dry-season morning baseline prior to peak pumping.',
      origin: 'simulated',
      createdAt: '2026-09-05T07:30:00.000Z',
    },
    {
      id: 'sim-m-2',
      sourceId: 'sim-mombasa-nyali',
      ec: 1120,
      tds: 720,
      salinity: 0.6,
      chloride: 175,
      temperature: 28.1,
      measurementDate: '2026-10-12',
      measurementMethod: 'handheld_meter',
      notes: 'Simulated reading after sustained afternoon abstraction.',
      origin: 'simulated',
      createdAt: '2026-10-12T15:10:00.000Z',
    },
    {
      id: 'sim-m-3',
      sourceId: 'sim-mombasa-nyali',
      ec: 1380,
      tds: 885,
      salinity: 0.7,
      chloride: 215,
      temperature: 28.5,
      measurementDate: '2026-11-18',
      measurementMethod: 'laboratory_report',
      notes: 'Simulated lab verification; TDS sits in WHO 600–1000 mg/L taste transition band.',
      origin: 'simulated',
      createdAt: '2026-11-18T11:00:00.000Z',
    },
    // Mombasa Likoni (elevated brackish/saline indicator)
    {
      id: 'sim-m-4',
      sourceId: 'sim-mombasa-likoni',
      ec: 2650,
      tds: 1690,
      salinity: 1.4,
      chloride: 540,
      temperature: 28.9,
      measurementDate: '2026-09-20',
      measurementMethod: 'laboratory_report',
      notes: 'Simulated baseline showing brackish TDS above 1000 mg/L WHO taste guidance.',
      origin: 'simulated',
      createdAt: '2026-09-20T09:15:00.000Z',
    },
    {
      id: 'sim-m-5',
      sourceId: 'sim-mombasa-likoni',
      ec: 3180,
      tds: 2040,
      salinity: 1.7,
      chloride: 685,
      temperature: 29.2,
      measurementDate: '2026-11-10',
      measurementMethod: 'handheld_meter',
      notes: 'Simulated elevated conductivity; chloride exceeds 250 mg/L secondary reference.',
      origin: 'simulated',
      createdAt: '2026-11-10T10:40:00.000Z',
    },
    // Kwale Mwabungo-Waa (tidal variation awareness)
    {
      id: 'sim-m-6',
      sourceId: 'sim-kwale-mwabungo',
      ec: 1450,
      tds: 930,
      salinity: 0.75,
      chloride: 235,
      temperature: 27.9,
      measurementDate: '2026-10-02',
      measurementMethod: 'handheld_meter',
      notes: 'Simulated low-tide reading.',
      origin: 'simulated',
      createdAt: '2026-10-02T06:45:00.000Z',
    },
    {
      id: 'sim-m-7',
      sourceId: 'sim-kwale-mwabungo',
      ec: 2290,
      tds: 1470,
      salinity: 1.2,
      chloride: 410,
      temperature: 28.3,
      measurementDate: '2026-11-21',
      measurementMethod: 'handheld_meter',
      notes: 'Simulated spring high-tide reading; follow-up paired low/high-tide sampling advised.',
      origin: 'simulated',
      createdAt: '2026-11-21T16:20:00.000Z',
    },
    // Kilifi shallow well (moderate EC, missing chloride/lab microbial check)
    {
      id: 'sim-m-8',
      sourceId: 'sim-kilifi-shallow',
      ec: 960,
      tds: null,
      salinity: null,
      chloride: null,
      temperature: 27.6,
      measurementDate: '2026-10-19',
      measurementMethod: 'handheld_meter',
      notes: 'Simulated handheld EC check only; no TDS/chloride or microbial test recorded.',
      origin: 'simulated',
      createdAt: '2026-10-19T12:00:00.000Z',
    },
    {
      id: 'sim-m-9',
      sourceId: 'sim-kilifi-shallow',
      ec: 1240,
      tds: 790,
      salinity: 0.6,
      chloride: null,
      temperature: 28.0,
      measurementDate: '2026-11-23',
      measurementMethod: 'handheld_meter',
      notes: 'Simulated follow-up; microbial E. coli testing required separately from salinity.',
      origin: 'simulated',
      createdAt: '2026-11-23T14:05:00.000Z',
    },
  ];

  return { sources, measurements };
}

function ensureStore(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSimulatedSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  return JSON.parse(raw) as DatabaseSchema;
}

function saveStore(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

export function classifyIndicator(
  m: WaterMeasurement | null
): 'low' | 'moderate' | 'elevated' | 'unassessed' {
  if (!m) return 'unassessed';

  // Use explicit measured indicators without fabricating conversions.
  // WHO taste guidance: TDS < 600 mg/L generally acceptable; > 1000 mg/L unpalatable.
  // Secondary KS 05-459 reference: chloride > 250 mg/L.
  if (
    (m.tds !== null && m.tds > 1000) ||
    (m.chloride !== null && m.chloride > 250) ||
    (m.ec !== null && m.ec > 2000) ||
    (m.salinity !== null && m.salinity >= 1.0)
  ) {
    return 'elevated';
  }

  if (
    (m.tds !== null && m.tds >= 600) ||
    (m.chloride !== null && m.chloride >= 150) ||
    (m.ec !== null && m.ec >= 1000) ||
    (m.salinity !== null && m.salinity >= 0.5)
  ) {
    return 'moderate';
  }

  return 'low';
}

export function listSources(): WaterSource[] {
  const db = ensureStore();
  return [...db.sources].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getSourceById(id: string): WaterSource | null {
  const db = ensureStore();
  return db.sources.find((s) => s.id === id) ?? null;
}

export function createSource(input: {
  name: string;
  sourceType: WaterSource['sourceType'];
  county: WaterSource['county'];
  area: string;
  approximateLat?: number | null;
  approximateLng?: number | null;
  description: string;
}): WaterSource {
  const db = ensureStore();
  const hasCoords =
    typeof input.approximateLat === 'number' &&
    typeof input.approximateLng === 'number';

  const newSource: WaterSource = {
    id: `src-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name,
    sourceType: input.sourceType,
    county: input.county,
    area: input.area,
    // Round to 2 decimal places (~1.1 km) to avoid exposing exact household coordinates
    approximateLocation: hasCoords
      ? {
          lat: Number(input.approximateLat!.toFixed(2)),
          lng: Number(input.approximateLng!.toFixed(2)),
          precisionNote: 'Rounded to ~1.1 km grid to protect household privacy',
        }
      : null,
    description: input.description,
    origin: 'community',
    createdAt: new Date().toISOString(),
  };

  db.sources.push(newSource);
  saveStore(db);
  return newSource;
}

export function listMeasurementsBySource(sourceId: string): WaterMeasurement[] {
  const db = ensureStore();
  return db.measurements
    .filter((m) => m.sourceId === sourceId)
    .sort((a, b) => {
      const dateCmp = b.measurementDate.localeCompare(a.measurementDate);
      return dateCmp !== 0 ? dateCmp : b.createdAt.localeCompare(a.createdAt);
    });
}

export function createMeasurement(
  sourceId: string,
  input: {
    ec: number | null;
    tds: number | null;
    salinity: number | null;
    chloride: number | null;
    temperature: number | null;
    measurementDate: string;
    measurementMethod: WaterMeasurement['measurementMethod'];
    notes: string;
  }
): WaterMeasurement {
  const db = ensureStore();
  const source = db.sources.find((s) => s.id === sourceId);
  if (!source) {
    throw new Error('Water source not found.');
  }

  const measurement: WaterMeasurement = {
    id: `meas-${crypto.randomUUID().slice(0, 8)}`,
    sourceId,
    ec: input.ec,
    tds: input.tds,
    salinity: input.salinity,
    chloride: input.chloride,
    temperature: input.temperature,
    measurementDate: input.measurementDate,
    measurementMethod: input.measurementMethod,
    notes: input.notes,
    origin: source.origin === 'simulated' ? 'community' : 'community',
    createdAt: new Date().toISOString(),
  };

  db.measurements.push(measurement);
  saveStore(db);
  return measurement;
}

export function getDashboardSummary(): DashboardSummary {
  const db = ensureStore();

  const sourcesWithLatest = db.sources
    .map((source) => {
      const history = listMeasurementsBySource(source.id);
      const latestMeasurement = history[0] ?? null;
      const previousMeasurement = history[1] ?? null;
      return {
        ...source,
        latestMeasurement,
        previousMeasurement,
        measurementCount: history.length,
        indicatorLevel: classifyIndicator(latestMeasurement),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const communitySources = sourcesWithLatest.filter((s) => s.origin === 'community');
  const simulatedSources = sourcesWithLatest.filter((s) => s.origin === 'simulated');

  const communityMeasurements = db.measurements.filter((m) => m.origin === 'community');
  const simulatedMeasurements = db.measurements.filter((m) => m.origin === 'simulated');

  const sourceMap = new Map(db.sources.map((s) => [s.id, s]));

  const recentMeasurements = [...db.measurements]
    .sort((a, b) => {
      const dateCmp = b.measurementDate.localeCompare(a.measurementDate);
      return dateCmp !== 0 ? dateCmp : b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, 12)
    .map((m) => {
      const src = sourceMap.get(m.sourceId);
      return {
        ...m,
        sourceName: src?.name ?? 'Unknown Source',
        county: src?.county ?? 'Other Coastal',
        area: src?.area ?? 'Unknown Area',
        sourceType: src?.sourceType ?? 'other',
      };
    });

  return {
    community: {
      sourceCount: communitySources.length,
      measurementCount: communityMeasurements.length,
      elevatedIndicatorCount: communitySources.filter(
        (s) => s.indicatorLevel === 'elevated'
      ).length,
    },
    simulated: {
      sourceCount: simulatedSources.length,
      measurementCount: simulatedMeasurements.length,
      elevatedIndicatorCount: simulatedSources.filter(
        (s) => s.indicatorLevel === 'elevated'
      ).length,
    },
    recentMeasurements,
    sourcesWithLatest,
  };
}
