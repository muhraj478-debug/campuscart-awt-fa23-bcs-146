import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// Works in both src and compiled dist/apps/api/src.
const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(
  here,
  here.includes(`${path.sep}dist${path.sep}`) ? '../../../../../..' : '../../..',
);
dotenv.config({ path: path.join(root, '.env'), quiet: true });
export const config = {
  port: Number(process.env.PORT || 4100),
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:3100',
  mongo: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campuscart?replicaSet=rs0',
  secret: process.env.JWT_SECRET || '',
  production: process.env.NODE_ENV === 'production',
  secure: process.env.COOKIE_SECURE === 'true',
  data: path.resolve(root, process.env.DATA_DIR || '.data'),
};
if (config.secret.length < 32 || config.secret === 'GENERATED_BY_SETUP')
  throw new Error('Run npm run setup first. JWT_SECRET must contain at least 32 characters.');
if (config.production && !config.secure)
  throw new Error('Production requires COOKIE_SECURE=true and HTTPS.');
