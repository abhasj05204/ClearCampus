import { randomUUID } from 'node:crypto';
import express, { type ErrorRequestHandler, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import pino from 'pino';
import type { HealthResponse, ApiError } from '@clearcampus/types';
import { emptyQuerySchema, type ApiEnv } from '@clearcampus/validation';
import type { DatabaseProbe, CatalogRepository } from '@clearcampus/database';
import { registerCatalog } from './catalog.js';
import { HttpError } from './errors.js';
import { authRouter } from './security/routes.js';
import type { ScopedAcademicAccess } from './security/resource.js';
import type { AuthService } from './security/service.js';

export function createApp(
  config: ApiEnv,
  db: DatabaseProbe,
  catalog?: CatalogRepository,
  auth?: AuthService,
  resources?: ScopedAcademicAccess,
) {
  const app = express();
  const log = pino({
    level: config.LOG_LEVEL,
    base: { service: 'clearcampus-api' },
    redact: ['req.headers.authorization', 'req.headers.cookie', 'password', 'DATABASE_URL'],
  });
  app.disable('x-powered-by');
  app.set('trust proxy', false); // Explicit trusted-proxy configuration is an F07/hosting gate.
  app.use((req, res, next) => {
    const requestId = randomUUID(),
      start = performance.now();
    res.locals.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('Cache-Control', 'no-store');
    res.on('finish', () =>
      log.info(
        {
          requestId,
          method: req.method,
          status: res.statusCode,
          durationMs: Math.round(performance.now() - start),
        },
        'request completed',
      ),
    );
    next();
  });
  app.use(helmet());
  app.use((req, _res, next) => {
    const origin = req.get('origin');
    if (origin && !config.ALLOWED_ORIGINS.includes(origin))
      return next(new HttpError(403, 'ORIGIN_DENIED', 'Origin not allowed'));
    next();
  });
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !!origin && config.ALLOWED_ORIGINS.includes(origin)),
      credentials: true,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-Acting-Grant', 'X-CSRF-Token', 'Idempotency-Key'],
      exposedHeaders: ['X-Request-Id'],
      maxAge: 600,
    }),
  );
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 120,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (_req, res) => respondError(res, 429, 'RATE_LIMITED', 'Too many requests'),
    }),
  );
  app.use(express.json({ limit: '32kb', strict: true }));
  const response = (
    res: Response,
    database: HealthResponse['database'],
    status: HealthResponse['status'],
  ): HealthResponse => ({
    status,
    service: 'clearcampus-api',
    apiVersion: 'v1',
    database,
    timestamp: new Date().toISOString(),
    requestId: res.locals.requestId as string,
  });
  const verifyQuery = (req: Request) => {
    if (!emptyQuerySchema.safeParse(req.query).success)
      throw new HttpError(400, 'INVALID_QUERY', 'Unexpected query parameters');
  };
  app.get('/api/v1/health', (req, res) => {
    verifyQuery(req);
    res.json(response(res, 'not_checked', 'ok'));
  });
  let inFlight: Promise<boolean> | undefined;
  const check = () =>
    (inFlight ??= (async () => {
      try {
        return await db.check();
      } catch {
        return false;
      } finally {
        inFlight = undefined;
      }
    })());
  app.get('/api/v1/ready', async (req, res) => {
    verifyQuery(req);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const connected = await Promise.race([
        check(),
        new Promise<boolean>((resolve) => {
          timer = setTimeout(() => resolve(false), 4500);
          timer.unref();
        }),
      ]);
      res
        .status(connected ? 200 : 503)
        .json(
          response(res, connected ? 'connected' : 'unavailable', connected ? 'ok' : 'unavailable'),
        );
    } finally {
      if (timer) clearTimeout(timer);
    }
  });
  registerCatalog(app, catalog);
  app.use('/api/v1/auth', authRouter(config, auth, resources));
  app.use((_req, res) => respondError(res, 404, 'NOT_FOUND', 'Resource not found'));
  const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof HttpError) {
      respondError(res, err.status, err.code, err.message);
      return;
    }
    // Prisma raw queries wrap SQLSTATE in P2010; never reflect DB messages or values.
    if (typeof err === 'object' && err !== null && 'code' in err && 'meta' in err) {
      const meta = err.meta as
        { code?: string; driverAdapterError?: { cause?: { originalCode?: string } } } | undefined;
      const sqlstate = meta?.driverAdapterError?.cause?.originalCode ?? meta?.code;
      if (['P2002', 'P2003', 'P2004', 'P2034'].includes(String(err.code))) {
        respondError(res, 409, 'STATE_CONFLICT', 'Resource state changed');
        return;
      }
      if (sqlstate === '42501') {
        respondError(res, 403, 'FORBIDDEN', 'Permission denied');
        return;
      }
      if (['23505', '23503', '23514', '40001', '40P01'].includes(sqlstate ?? '')) {
        respondError(res, 409, 'STATE_CONFLICT', 'Resource state changed');
        return;
      }
    }
    const status =
      typeof err === 'object' && err !== null && 'status' in err ? err.status : undefined;
    if (status === 413) {
      respondError(res, 413, 'PAYLOAD_TOO_LARGE', 'Request payload too large');
      return;
    }
    if (status === 400) {
      respondError(res, 400, 'INVALID_JSON', 'Malformed JSON body');
      return;
    }
    log.error({ requestId: res.locals.requestId }, 'unhandled request error');
    respondError(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  };
  app.use(errorHandler);
  return app;
}
function respondError(res: Response, status: number, code: string, message: string) {
  const body: ApiError = { code, message, requestId: res.locals.requestId as string };
  res.status(status).json(body);
}
