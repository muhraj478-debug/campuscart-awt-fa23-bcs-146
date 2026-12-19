import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-not-for-production-1234567890';
process.env.DATA_DIR = '.data/test-api';
const { createApp } = await import('../apps/api/src/app.js');
const { UserModel, ProductModel, CartModel, OrderModel, NoteModel, initModels } =
  await import('../apps/api/src/models.js');
const { seedDemo } = await import('../apps/api/src/seed.js');
let db: MongoMemoryReplSet, app: ReturnType<typeof createApp>;
const origin = 'http://localhost:3100';
let adminCookie: string[], studentCookie: string[], secondCookie: string[];
let sample: string;
function actor(cookie: string[]) {
  return {
    get: (url: string) => request(app).get(url).set('Cookie', cookie),
    post: (url: string) => request(app).post(url).set('Cookie', cookie).set('Origin', origin),
    put: (url: string) => request(app).put(url).set('Cookie', cookie).set('Origin', origin),
    patch: (url: string) => request(app).patch(url).set('Cookie', cookie).set('Origin', origin),
    delete: (url: string) => request(app).delete(url).set('Cookie', cookie).set('Origin', origin),
  };
}
const productBody = (name = 'Integration test item', quantity = 10) => ({
  name,
  description: 'A complete product for integration testing.',
  price: 125.5,
  category: 'Books',
  quantity,
  image: '/products/books.svg',
  featured: false,
});
before(async () => {
  db = await MongoMemoryReplSet.create({
    binary: { version: '7.0.24' },
    instanceOpts: [{ args: process.platform === 'win32' ? [] : ['--nounixsocket'] }],
    replSet: { count: 1, storageEngine: 'wiredTiger', ip: '127.0.0.1' },
  });
  await mongoose.connect(db.getUri('campuscart_test'));
  await initModels();
  await seedDemo();
  app = createApp();
  const admin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@campuscart.local', password: 'CampusAdmin!2026' })
    .expect(200);
  adminCookie = admin.headers['set-cookie'] as unknown as string[];
  const student = await request(app)
    .post('/api/auth/login')
    .send({ email: 'student@campuscart.local', password: 'CampusStudent!2026' })
    .expect(200);
  studentCookie = student.headers['set-cookie'] as unknown as string[];
  const second = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Second Student', email: 'second@example.test', password: 'SecondStudent!2026' })
    .expect(201);
  secondCookie = second.headers['set-cookie'] as unknown as string[];
  sample = (await ProductModel.findOne({ name: 'Studio wireless headphones' }))!._id.toString();
});
after(async () => {
  await mongoose.disconnect();
  if (db) await db.stop();
});
test('health, structured 404, request logging headers, malformed JSON', async () => {
  await request(app).get('/api/openapi.json').expect(200);
  const health = await request(app).get('/api/health').expect(200);
  assert.equal(health.body.data.status, 'ok');
  assert.ok(health.headers['x-request-id']);
  await request(app).get('/api/unknown').expect(404);
  await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{broken')
    .expect(400);
});
test('catalog filtering, sorting, pagination, populated seller and stock virtual', async () => {
  const list = await request(app)
    .get('/api/products?category=Electronics&inStock=true&sort=price-asc&limit=2')
    .expect(200);
  assert.equal(list.body.data.length, 2);
  assert.ok(list.body.meta.total >= 2);
  assert.equal(list.body.data[0].category, 'Electronics');
  assert.ok(list.body.data[0].price <= list.body.data[1].price);
  assert.equal(list.body.data[0].inStock, true);
  assert.equal(typeof list.body.data[0].seller.name, 'string');
  const search = await request(app).get('/api/products?q=wireless%20headphones').expect(200);
  assert.equal(search.body.data.length, 1);
  const literal = await request(app).get('/api/products?q=%5B').expect(200);
  assert.equal(literal.body.data.length, 0);
  await request(app).get('/api/products?limit=10000').expect(400);
  await request(app).get('/api/products/not-an-id').expect(400);
  await request(app).get('/api/products/000000000000000000000000').expect(404);
});
test('registration cannot assign admin role and invalid login is rejected', async () => {
  await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Role Attempt',
      email: 'role@example.test',
      password: 'StudentPassword!123',
      role: 'admin',
    })
    .expect(400);
  await request(app)
    .post('/api/auth/login')
    .send({ email: 'student@campuscart.local', password: 'WrongPassword!2026' })
    .expect(401);
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Existing User', email: 'second@example.test', password: 'SecondStudent!2026' })
    .expect(409);
});
test('HttpOnly cookie, no password disclosure, protected routes, role checks and origin guard', async () => {
  await request(app)
    .post('/api/auth/login')
    .set('Origin', 'https://other.example')
    .send({ email: 'student@campuscart.local', password: 'CampusStudent!2026' })
    .expect(403);
  assert.match(studentCookie.join(';'), /HttpOnly/);
  assert.match(studentCookie.join(';'), /SameSite=Lax/);
  const me = await actor(studentCookie).get('/api/auth/me').expect(200);
  assert.equal(me.body.data.password, undefined);
  assert.equal(me.body.data.role, 'student');
  await request(app).get('/api/cart').expect(401);
  await actor(studentCookie).post('/api/products').send(productBody()).expect(403);
  await request(app)
    .post('/api/notes')
    .set('Cookie', studentCookie)
    .set('Origin', 'https://other.example')
    .send({ title: 'Blocked' })
    .expect(403);
});
test('admin product CRUD and server validation', async () => {
  const created = await actor(adminCookie).post('/api/products').send(productBody()).expect(201);
  const id = created.body.data._id;
  await actor(adminCookie).patch(`/api/products/${id}`).send({ price: -1 }).expect(400);
  const updated = await actor(adminCookie)
    .put(`/api/products/${id}`)
    .send({ price: 150, quantity: 3 })
    .expect(200);
  assert.equal(updated.body.data.price, 150);
  await actor(adminCookie).delete(`/api/products/${id}`).expect(200);
  await request(app).get(`/api/products/${id}`).expect(404);
  assert.equal((await ProductModel.findById(id))!.archived, true);
});
test('cart rejects invalid stock and duplicate concurrent edits remain one line', async () => {
  await actor(studentCookie).put('/api/cart').send({ productId: sample, quantity: 0 }).expect(400);
  await actor(studentCookie).put('/api/cart').send({ productId: sample, quantity: 20 }).expect(409);
  await Promise.all([
    actor(studentCookie).put('/api/cart').send({ productId: sample, quantity: 2 }).expect(200),
    actor(studentCookie).put('/api/cart').send({ productId: sample, quantity: 2 }).expect(200),
  ]);
  const cart = await actor(studentCookie).get('/api/cart').expect(200);
  assert.equal(cart.body.data.length, 1);
  assert.equal(cart.body.data[0].quantity, 2);
});
test('checkout uses database prices, clears cart, decrements stock and is idempotent', async () => {
  const before = (await ProductModel.findById(sample))!.quantity;
  const key = randomUUID();
  const order = await actor(studentCookie)
    .post('/api/orders')
    .set('Idempotency-Key', key)
    .send({ pickup: 'Library · Ground floor' })
    .expect(201);
  assert.equal(order.body.data.total, 9000);
  assert.equal(order.body.data.items[0].price, 4500);
  assert.equal((await ProductModel.findById(sample))!.quantity, before - 2);
  assert.equal((await actor(studentCookie).get('/api/cart')).body.data.length, 0);
  const again = await actor(studentCookie)
    .post('/api/orders')
    .set('Idempotency-Key', key)
    .send({ pickup: 'Library · Ground floor' })
    .expect(200);
  assert.equal(again.body.data._id, order.body.data._id);
  assert.equal(await OrderModel.countDocuments({ checkoutKey: key }), 1);
  await actor(studentCookie)
    .post('/api/orders')
    .send({ pickup: 'Library · Ground floor' })
    .expect(400);
});
test('order ownership, cancellation restores stock only once, illegal transition rejected', async () => {
  const own = await actor(studentCookie).get('/api/orders').expect(200);
  const id = own.body.data[0]._id;
  await actor(secondCookie).patch(`/api/orders/${id}`).send({ status: 'cancelled' }).expect(404);
  await actor(studentCookie).patch(`/api/orders/${id}`).send({ status: 'ready' }).expect(403);
  const before = (await ProductModel.findById(sample))!.quantity;
  await actor(studentCookie).patch(`/api/orders/${id}`).send({ status: 'cancelled' }).expect(200);
  assert.equal((await ProductModel.findById(sample))!.quantity, before + 2);
  await actor(studentCookie).patch(`/api/orders/${id}`).send({ status: 'cancelled' }).expect(403);
  assert.equal((await ProductModel.findById(sample))!.quantity, before + 2);
  await actor(adminCookie).patch(`/api/orders/${id}`).send({ status: 'ready' }).expect(409);
});
test('concurrent checkout cannot oversell the last item', async () => {
  const p = await ProductModel.create({
    ...productBody('The very last item', 1),
    seller: (await UserModel.findOne({ role: 'admin' }))!._id,
  });
  await actor(studentCookie)
    .put('/api/cart')
    .send({ productId: p._id.toString(), quantity: 1 })
    .expect(200);
  await actor(secondCookie)
    .put('/api/cart')
    .send({ productId: p._id.toString(), quantity: 1 })
    .expect(200);
  const results = await Promise.all([
    actor(studentCookie)
      .post('/api/orders')
      .set('Idempotency-Key', randomUUID())
      .send({ pickup: 'Hostel · Reception' }),
    actor(secondCookie)
      .post('/api/orders')
      .set('Idempotency-Key', randomUUID())
      .send({ pickup: 'Hostel · Reception' }),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await ProductModel.findById(p._id))!.quantity, 0);
  assert.equal(await OrderModel.countDocuments({ 'items.product': p._id }), 1);
});
test('failed multi-item checkout rolls back every stock change', async () => {
  const user = await UserModel.findOne({ email: 'second@example.test' });
  await CartModel.updateOne({ user: user!._id }, { $set: { items: [] } });
  const p1 = await ProductModel.create({
    ...productBody('Rollback first product', 4),
    seller: (await UserModel.findOne({ role: 'admin' }))!._id,
  });
  const p2 = await ProductModel.create({
    ...productBody('Rollback missing product', 1),
    seller: (await UserModel.findOne({ role: 'admin' }))!._id,
  });
  await actor(secondCookie)
    .put('/api/cart')
    .send({ productId: p1._id.toString(), quantity: 2 })
    .expect(200);
  await actor(secondCookie)
    .put('/api/cart')
    .send({ productId: p2._id.toString(), quantity: 1 })
    .expect(200);
  await ProductModel.updateOne({ _id: p2._id }, { $set: { quantity: 0 } });
  await actor(secondCookie)
    .post('/api/orders')
    .set('Idempotency-Key', randomUUID())
    .send({ pickup: 'Library · Ground floor' })
    .expect(409);
  assert.equal((await ProductModel.findById(p1._id))!.quantity, 4);
  assert.equal((await CartModel.findOne({ user: user!._id }))!.items.length, 2);
});
test('private note CRUD, isolation and export', async () => {
  const created = await actor(studentCookie)
    .post('/api/notes')
    .send({ title: 'Private test note', content: 'This must stay private.' })
    .expect(201);
  const id = created.body.data._id;
  await actor(secondCookie)
    .patch(`/api/notes/${id}`)
    .send({ title: 'Edited by someone else' })
    .expect(404);
  await actor(secondCookie).delete(`/api/notes/${id}`).expect(404);
  const other = await actor(secondCookie).get('/api/notes').expect(200);
  assert.ok(!other.body.data.some((n: { _id: string }) => n._id === id));
  const updated = await actor(studentCookie)
    .patch(`/api/notes/${id}`)
    .send({ completed: true })
    .expect(200);
  assert.equal(updated.body.data.completed, true);
  const exported = await actor(studentCookie).get('/api/notes/export').expect(200);
  assert.match(exported.text, /Private test note/);
  assert.match(exported.headers['content-disposition'], /attachment/);
  await actor(studentCookie).delete(`/api/notes/${id}`).expect(200);
});
test('admin order fulfillment transitions and dashboard population', async () => {
  const open = await OrderModel.findOne({ status: 'placed' });
  assert.ok(open);
  await actor(adminCookie).patch(`/api/orders/${open._id}`).send({ status: 'ready' }).expect(200);
  await actor(adminCookie)
    .patch(`/api/orders/${open._id}`)
    .send({ status: 'completed' })
    .expect(200);
  await actor(adminCookie)
    .patch(`/api/orders/${open._id}`)
    .send({ status: 'cancelled' })
    .expect(409);
  const dashboard = await actor(adminCookie).get('/api/dashboard').expect(200);
  assert.ok(dashboard.body.data.products >= 12);
  assert.ok(dashboard.body.data.users >= 3);
  assert.ok(dashboard.body.data.categories.length > 0);
  assert.equal(typeof dashboard.body.data.recentOrders[0].user.name, 'string');
  await actor(studentCookie).get('/api/dashboard/inventory.csv').expect(403);
  const csv = await actor(adminCookie).get('/api/dashboard/inventory.csv').expect(200);
  assert.match(csv.text, /Name,Category/);
});
test('logout revokes the server session and copied old cookies no longer work', async () => {
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'second@example.test', password: 'SecondStudent!2026' })
    .expect(200);
  const cookie = login.headers['set-cookie'] as unknown as string[];
  await actor(cookie).post('/api/auth/logout').expect(200);
  await actor(cookie).get('/api/auth/me').expect(401);
});

test('demo seeding preserves renamed products, edited stock and deleted notes', async () => {
  const product = await ProductModel.findOne({ name: 'The essential study notebook' });
  assert.ok(product);
  const total = await ProductModel.countDocuments();
  const user = await UserModel.findOne({ email: 'student@campuscart.local' });
  assert.ok(user);
  await ProductModel.updateOne(
    { _id: product._id },
    { $set: { name: 'My renamed notebook', quantity: 3, archived: true } },
  );
  await NoteModel.deleteMany({ user: user._id });
  await seedDemo();
  assert.equal(await ProductModel.countDocuments(), total);
  const preserved = await ProductModel.findById(product._id);
  assert.equal(preserved!.name, 'My renamed notebook');
  assert.equal(preserved!.quantity, 3);
  assert.equal(preserved!.archived, true);
  assert.equal(await NoteModel.countDocuments({ user: user._id }), 0);
});
