import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { MAX_FILES, MAX_UPLOAD_MB } from '../../shared/rules.ts';
import { ROOT, UPLOAD_DIR, config } from './config.ts';
import { loadUser } from './lib/auth.ts';
import { HttpError, notFound } from './lib/errors.ts';
import { apiLimit } from './lib/http.ts';
import { admin } from './routes/admin.ts';
import { auth } from './routes/auth.ts';
import { complaints } from './routes/complaints.ts';
import { general } from './routes/general.ts';

export function createApp() {
  const app = express();
  app.set('trust proxy', config.trustProxy);
  app.use(
    helmet({
      // OpenStreetMap's tile servers refuse requests without a referrer.
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'blob:', 'https://tile.openstreetmap.org'],
          // The heading typeface, Amaranth, comes from Google Fonts. Nothing else is loaded from there.
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
          connectSrc: ["'self'"],
          upgradeInsecureRequests: config.secureCookie ? [] : null,
        },
      },
      strictTransportSecurity: config.secureCookie,
    }),
  );
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '50kb' }));

  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true, index: false }));

  const api = express.Router();
  api.use(apiLimit, loadUser);
  api.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  api.get('/ping', (_req, res) => void res.json({ ok: true }));
  api.use('/auth', auth);
  api.use('/complaints', complaints);
  api.use('/admin', admin);
  api.use('/', general);
  api.use((_req, _res, next) => next(notFound('This address does not exist.')));
  app.use('/api', api);

  const dist = resolve(ROOT, 'dist');
  if (existsSync(resolve(dist, 'index.html'))) {
    app.use('/assets', express.static(resolve(dist, 'assets'), { maxAge: '1y', immutable: true }));
    app.use(express.static(dist, { maxAge: '1h' }));
    app.get(/^(?!\/(api|uploads|assets)\/).*/, (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(resolve(dist, 'index.html'));
    });
  }

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) return void res.status(err.status).json({ error: err.message, fields: err.fields });
    if (err instanceof multer.MulterError) {
      const m = err.code === 'LIMIT_FILE_SIZE' ? `Each photo must be under ${MAX_UPLOAD_MB} MB.` : `Upload up to ${MAX_FILES} photos.`;
      return void res.status(400).json({ error: m, fields: { photos: m } });
    }
    if (err?.status >= 400 && err.status < 500) return void res.status(err.status).json({ error: 'That request could not be read.' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
  });
  return app;
}
