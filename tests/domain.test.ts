import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Inventory, isCategory, subtotal, money, type InventoryItem } from '@campuscart/shared';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
process.env.JWT_SECRET = 'test-only-secret-not-for-production-1234567890';
const { csvCell } = await import('../apps/api/src/utils.js');
test('currency totals use integer cents', () => {
  assert.match(money(125.5), /125\.5/);
  assert.equal(
    subtotal([
      { price: 0.1, quantity: 3 },
      { price: 0.2, quantity: 2 },
    ]),
    0.7,
  );
});
test('typed inventory rejects duplicates and invalid quantities and returns copies', () => {
  const inv = new Inventory<InventoryItem>();
  const item = { id: 1, name: 'Book', category: 'Books' as const, quantity: 2, price: 50 };
  assert.equal(inv.addItem(item), true);
  assert.equal(inv.addItem(item), false);
  assert.equal(inv.updateItemQuantity(1, -1), false);
  assert.equal(inv.updateItemQuantity(99, 1), false);
  const copy = inv.getItemById(1)!;
  copy.quantity = 99;
  assert.equal(inv.getItemById(1)!.quantity, 2);
  assert.equal(inv.listItemsByCategory('Books').length, 1);
  assert.equal(inv.removeItem(1), true);
  assert.equal(inv.removeItem(1), false);
  assert.ok(isCategory('Books'));
  assert.ok(!isCategory({ category: 'Books' }));
});
test('CSV quotes values and neutralizes spreadsheet formulas', () => {
  assert.equal(csvCell('=SUM(A1)'), '"\'=SUM(A1)"');
  assert.equal(csvCell('a"b'), '"a""b"');
});
test('filesystem notes create, read, append, duplicate refusal, path confinement and delete', () => {
  const name = `test-${randomUUID()}`;
  const run = (...args: string[]) =>
    spawnSync(process.execPath, ['scripts/notes.mjs', ...args], { encoding: 'utf8' });
  assert.equal(run('append', name, 'missing').status, 1);
  assert.equal(run('create', name, 'First line').status, 0);
  assert.equal(run('create', name, 'overwrite').status, 1);
  assert.equal(run('append', name, 'Second line').status, 0);
  assert.match(run('view', name).stdout, /First line\nSecond line/);
  assert.equal(run('create', '../escape', 'No').status, 1);
  assert.equal(run('delete', name).status, 0);
  assert.equal(run('view', name).status, 1);
});
