import { z } from 'zod';
import mongoose from 'mongoose';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid resource ID');
export const getId = (value: unknown) => objectId.parse(value);
export function assertFound<T>(
  value: T | null | undefined,
  message = 'Resource not found',
): asserts value is T {
  if (!value) throw new AppError(404, message);
}
let logQueue = Promise.resolve();
export function logLine(file: string, value: Record<string, unknown>) {
  logQueue = logQueue
    .then(async () => {
      await mkdir(path.join(config.data, 'logs'), { recursive: true });
      await appendFile(
        path.join(config.data, 'logs', file),
        JSON.stringify({ time: new Date().toISOString(), ...value }) + '\n',
        'utf8',
      );
    })
    .catch((error) => console.error('File logging failed:', error.message));
  return logQueue;
}
export function csvCell(value: unknown): string {
  let s = String(value ?? '');
  if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export async function connectDatabase() {
  await mongoose.connect(config.mongo, { serverSelectionTimeoutMS: 5000 });
}
