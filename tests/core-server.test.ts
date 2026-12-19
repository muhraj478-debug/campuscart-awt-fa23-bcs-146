import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
// Core module example is JavaScript on purpose, matching Labs 01–02.
// @ts-expect-error The standalone classroom example has no declaration file.
const { handler } = await import('../scripts/basic-server.mjs');
test('core HTTP/URL server handles greeting, validated math, search and 404', async () => {
  const server = http.createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  try {
    assert.equal(
      (await (await fetch(base + '/greet?name=Muhammad')).json()).message,
      'Hello, Muhammad!',
    );
    assert.equal((await (await fetch(base + '/math?a=5&b=10')).json()).sum, 15);
    assert.equal((await fetch(base + '/math?a=NaN&b=2')).status, 400);
    assert.equal(
      (await (await fetch(base + '/search?q=notebook&maxPrice=1000')).json()).data.length,
      1,
    );
    assert.equal((await fetch(base + '/missing')).status, 404);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
