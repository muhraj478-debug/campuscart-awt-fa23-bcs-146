import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env'), quiet: true });
const port = Number(process.env.MONGO_PORT || 27017);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid MONGO_PORT');
await new Promise<void>((resolve, reject) => {
  const probe = net.createServer();
  probe.once('error', () => reject(new Error(`MongoDB port ${port} is occupied. Existing databases have not been changed.`)));
  probe.listen(port, '127.0.0.1', () => probe.close(() => resolve()));
});
const dbPath = path.join(root, '.data', 'mongo');
await mkdir(dbPath, { recursive: true });
const systemBinary = process.env.MONGO_BINARY_PATH;
const db = await MongoMemoryReplSet.create({
  binary: { version: process.env.MONGO_BINARY_VERSION || '7.0.24', ...(systemBinary ? { systemBinary } : {}) },
  instanceOpts: [{ port, dbPath, args: process.platform === 'win32' ? [] : ['--nounixsocket'] }],
  replSet: { name: 'rs0', count: 1, storageEngine: 'wiredTiger', ip: '127.0.0.1' },
});
console.log(`Persistent CampusCart MongoDB ready at mongodb://127.0.0.1:${port}/campuscart?replicaSet=rs0`);
let stopping = false;
async function stop() { if (stopping) return; stopping = true; await db.stop({ doCleanup: false, force: false }); process.exit(0); }
process.on('SIGINT', stop);
process.on('SIGTERM', stop);