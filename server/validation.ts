import { z } from 'zod';

export const createSourceSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Source name must be at least 2 characters.')
      .max(100, 'Source name must be 100 characters or fewer.'),
    sourceType: z.enum(['borehole', 'shallow_well', 'other']),
    county: z.enum(['Mombasa', 'Kwale', 'Kilifi', 'Other Coastal']),
    area: z
      .string()
      .trim()
      .min(2, 'Area or community name must be at least 2 characters.')
      .max(100, 'Area must be 100 characters or fewer.'),
    approximateLat: z
      .union([z.number().min(-5.5).max(-1.5), z.null(), z.undefined()])
      .optional(),
    approximateLng: z
      .union([z.number().min(38.5).max(41.8), z.null(), z.undefined()])
      .optional(),
    description: z
      .string()
      .trim()
      .max(500, 'Description must be 500 characters or fewer.')
      .optional()
      .default(''),
  })
  .refine(
    (data) => {
      const hasLat = typeof data.approximateLat === 'number';
      const hasLng = typeof data.approximateLng === 'number';
      return hasLat === hasLng;
    },
    {
      message: 'Provide both approximate latitude and longitude, or leave both blank.',
      path: ['approximateLat'],
    }
  );

const optionalFiniteNumber = (min: number, max: number, label: string) =>
  z
    .union([
      z.number().finite().min(min, `${label} must be at least ${min}.`).max(max, `${label} must not exceed ${max}.`),
      z.null(),
      z.undefined(),
    ])
    .optional()
    .transform((v) => (typeof v === 'number' ? Number(v.toFixed(2)) : null));

export const createMeasurementSchema = z
  .object({
    ec: optionalFiniteNumber(0, 100000, 'Electrical conductivity (µS/cm)'),
    tds: optionalFiniteNumber(0, 60000, 'TDS (mg/L)'),
    salinity: optionalFiniteNumber(0, 60, 'Salinity (ppt)'),
    chloride: optionalFiniteNumber(0, 35000, 'Chloride (mg/L)'),
    temperature: optionalFiniteNumber(0, 50, 'Temperature (°C)'),
    measurementDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Measurement date must use YYYY-MM-DD format.')
      .refine((dateStr) => {
        const parsed = new Date(`${dateStr}T00:00:00Z`);
        if (Number.isNaN(parsed.getTime())) return false;
        const maxFuture = new Date();
        maxFuture.setUTCDate(maxFuture.getUTCDate() + 1);
        return parsed <= maxFuture;
      }, 'Measurement date cannot be in the future.'),
    measurementMethod: z.enum(['handheld_meter', 'laboratory_report']),
    notes: z
      .string()
      .trim()
      .max(500, 'Notes must be 500 characters or fewer.')
      .optional()
      .default(''),
  })
  .refine(
    (data) =>
      data.ec !== null ||
      data.tds !== null ||
      data.salinity !== null ||
      data.chloride !== null,
    {
      message:
        'Enter at least one water-quality reading (EC, TDS, Salinity, or Chloride). Missing values are never guessed.',
    }
  );

export const analysisRequestSchema = z.object({
  sourceId: z.string().trim().min(1, 'sourceId is required.').max(100),
  measurementId: z.string().trim().max(100).optional(),
});
