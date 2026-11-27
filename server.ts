import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import {
  createMeasurement,
  createSource,
  getDashboardSummary,
  getSourceById,
  listMeasurementsBySource,
  listSources,
} from './server/store.ts';
import {
  analysisRequestSchema,
  createMeasurementSchema,
  createSourceSchema,
} from './server/validation.ts';
import { generateSalinityAnalysis } from './server/gemini.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please wait a moment and try again.' },
  });

  const analysisLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'AI analysis rate limit reached. Please wait up to a minute before requesting another assessment.',
    },
  });

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'AquaGuard AI API',
      geminiConfigured:
        Boolean(process.env.GEMINI_API_KEY) &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/dashboard', (_req: Request, res: Response) => {
    const summary = getDashboardSummary();
    res.json(summary);
  });

  app.get('/api/sources', (_req: Request, res: Response) => {
    const sources = listSources();
    res.json({ sources });
  });

  app.post('/api/sources', (req: Request, res: Response) => {
    const parsed = createSourceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }

    const created = createSource(parsed.data);
    res.status(201).json({ source: created });
  });

  app.get('/api/sources/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const source = getSourceById(id);
    if (!source) {
      res.status(404).json({ error: 'Water source not found.' });
      return;
    }
    const measurements = listMeasurementsBySource(id);
    res.json({ source, measurements });
  });

  app.get('/api/sources/:id/measurements', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const source = getSourceById(id);
    if (!source) {
      res.status(404).json({ error: 'Water source not found.' });
      return;
    }
    const measurements = listMeasurementsBySource(id);
    res.json({ measurements });
  });

  app.post('/api/sources/:id/measurements', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const source = getSourceById(id);
    if (!source) {
      res.status(404).json({ error: 'Water source not found.' });
      return;
    }

    const parsed = createMeasurementSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }

    const created = createMeasurement(id, parsed.data);
    res.status(201).json({ measurement: created });
  });

  app.post(
    '/api/analysis',
    analysisLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const parsed = analysisRequestSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: 'Validation failed',
            details: parsed.error.issues.map((i) => ({
              path: i.path.join('.'),
              message: i.message,
            })),
          });
          return;
        }

        const source = getSourceById(parsed.data.sourceId);
        if (!source) {
          res.status(404).json({ error: 'Water source not found.' });
          return;
        }

        const history = listMeasurementsBySource(source.id);
        if (history.length === 0) {
          res.status(400).json({
            error:
              'No measurements recorded for this source yet. Log at least one measurement before requesting AI analysis.',
          });
          return;
        }

        const targetMeasurement = parsed.data.measurementId
          ? history.find((m) => m.id === parsed.data.measurementId)
          : history[0];

        if (!targetMeasurement) {
          res.status(404).json({ error: 'Target measurement not found.' });
          return;
        }

        const analysis = await generateSalinityAnalysis({
          source,
          targetMeasurement,
          history,
        });

        res.json({ analysis, targetMeasurementId: targetMeasurement.id });
      } catch (err) {
        next(err);
      }
    }
  );

  // Centralized API error handler
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const errorObj = err as Error & { statusCode?: number; status?: number };
    const status = errorObj.statusCode || errorObj.status || 500;
    const message =
      errorObj.message || 'An unexpected server error occurred.';
    console.error('[AquaGuard API Error]', message);
    res.status(status).json({ error: message });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(500).send('Frontend build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AquaGuard AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AquaGuard AI server:', err);
  process.exit(1);
});
