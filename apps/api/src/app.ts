import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import mongoose from 'mongoose';
import { config, root } from './config.js';
import { errorHandler, originGuard } from './middleware.js';
import { logLine } from './utils.js';
import auth from './routes/auth.js';
import products from './routes/products.js';
import cart from './routes/cart.js';
import orders from './routes/orders.js';
import notes from './routes/notes.js';
import dashboard from './routes/dashboard.js';
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.origin, credentials: true }));
  app.use(express.json({ limit: '64kb' }));
  app.use(express.urlencoded({ extended: false, limit: '64kb' }));
  app.use(cookieParser());
  app.use(originGuard);
  app.use((req, res, next) => {
    const started = Date.now();
    res.setHeader('X-Request-ID', randomUUID());
    res.on(
      'finish',
      () =>
        void logLine('requests.jsonl', {
          method: req.method,
          path: req.path,
          status: res.statusCode,
          durationMs: Date.now() - started,
        }),
    );
    next();
  });
  app.get('/api/openapi.json', (_req, res) => res.sendFile(path.join(root, 'docs/openapi.json')));
  app.get('/api/health', (_req, res) =>
    res
      .status(mongoose.connection.readyState === 1 ? 200 : 503)
      .json({
        data: {
          status: mongoose.connection.readyState === 1 ? 'ok' : 'unavailable',
          service: 'campuscart-api',
        },
      }),
  );
  app.use('/api/auth', auth);
  app.use('/api/products', products);
  app.use('/api/cart', cart);
  app.use('/api/orders', orders);
  app.use('/api/notes', notes);
  app.use('/api/dashboard', dashboard);
  app.use(express.static(path.join(root, 'apps/api/public')));
  app.use((_req, res) =>
    res.status(404).json({ error: { message: 'Route not found', status: 404 } }),
  );
  app.use(errorHandler);
  return app;
}
