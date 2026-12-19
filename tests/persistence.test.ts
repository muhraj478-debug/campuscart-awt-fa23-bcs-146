import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { MongoClient } from 'mongodb';
test('WiredTiger data survives a database stop and restart without cleanup', async () => {
  const dbPath = await mkdtemp(path.join(os.tmpdir(), 'campuscart-persistence-'));
  let db: MongoMemoryReplSet | undefined;
  let client: MongoClient | undefined;
  try {
    let port: number | undefined;
    const create = () =>
      MongoMemoryReplSet.create({
        binary: { version: '7.0.24' },
        instanceOpts: [
          { port, dbPath, args: process.platform === 'win32' ? [] : ['--nounixsocket'] },
        ],
        replSet: {
          name: 'persistence-test',
          count: 1,
          storageEngine: 'wiredTiger',
          ip: '127.0.0.1',
        },
      });
    db = await create();
    port = Number(new URL(db.getUri('persist_test')).port);
    client = new MongoClient(db.getUri('persist_test'));
    await client.connect();
    await client.db().collection('proof').insertOne({ marker: 'keep-my-record' });
    await client.close();
    await db.stop({ doCleanup: false, force: false });
    db = await create();
    client = new MongoClient(db.getUri('persist_test'));
    await client.connect();
    assert.equal(
      (await client.db().collection('proof').findOne({ marker: 'keep-my-record' }))?.marker,
      'keep-my-record',
    );
  } finally {
    await client?.close();
    await db?.stop({ doCleanup: false, force: false });
    await rm(dbPath, { recursive: true, force: true });
  }
});
