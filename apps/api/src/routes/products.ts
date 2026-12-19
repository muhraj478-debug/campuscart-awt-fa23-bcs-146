import { Router } from 'express';
import { z } from 'zod';
import { categories } from '@campuscart/shared';
import { ProductModel } from '../models.js';
import { requireAuth, requireAdmin } from '../middleware.js';
import { assertFound, getId, logLine } from '../utils.js';
const router = Router();
const input = z
  .object({
    name: z.string().trim().min(3).max(120),
    description: z.string().trim().min(10).max(2000),
    price: z
      .number()
      .positive()
      .max(1000000)
      .refine(
        (v) => Math.abs(v * 100 - Math.round(v * 100)) < 0.00001,
        'Use at most 2 decimal places',
      ),
    category: z.enum(categories),
    quantity: z.number().int().min(0).max(10000),
    image: z.enum([
      '/products/headphones.svg',
      '/products/keyboard.svg',
      '/products/books.svg',
      '/products/notebook.svg',
      '/products/backpack.svg',
      '/products/bottle.svg',
      '/products/hoodie.svg',
      '/products/coffee.svg',
      '/products/calculator.svg',
    ]),
    featured: z.boolean().default(false),
  })
  .strict();
const querySchema = z.object({
  q: z.string().max(100).optional(),
  category: z.enum(categories).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  inStock: z.enum(['true', 'false']).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'price-asc', 'price-desc', 'name']).default('newest'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});
router.get('/', async (req, res) => {
  const q = querySchema.parse(req.query);
  const filter: Record<string, unknown> = { archived: false };
  if (q.q) {
    const words = q.q.trim().split(/\s+/).filter(Boolean);
    if (words.length)
      filter.$and = words.map((word) => {
        const safe = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return {
          $or: [
            { name: { $regex: safe, $options: 'i' } },
            { description: { $regex: safe, $options: 'i' } },
          ],
        };
      });
  }
  if (q.category) filter.category = q.category;
  if (q.minPrice !== undefined || q.maxPrice !== undefined)
    filter.price = {
      ...(q.minPrice !== undefined ? { $gte: q.minPrice } : {}),
      ...(q.maxPrice !== undefined ? { $lte: q.maxPrice } : {}),
    };
  if (q.inStock) filter.quantity = q.inStock === 'true' ? { $gt: 0 } : 0;
  if (q.featured) filter.featured = q.featured === 'true';
  const sorts: Record<string, Record<string, 1 | -1>> = {
    newest: { createdAt: -1, _id: -1 },
    'price-asc': { price: 1, _id: 1 },
    'price-desc': { price: -1, _id: 1 },
    name: { name: 1, _id: 1 },
  };
  const [data, total] = await Promise.all([
    ProductModel.find(filter)
      .sort(sorts[q.sort])
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .populate('seller', 'name'),
    ProductModel.countDocuments(filter),
  ]);
  res.json({ data, meta: { total, page: q.page, pages: Math.ceil(total / q.limit) } });
});
router.get('/:id', async (req, res) => {
  const product = await ProductModel.findOne({
    _id: getId(req.params.id),
    archived: false,
  }).populate('seller', 'name');
  assertFound(product, 'Product not found');
  res.json({ data: product });
});
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const data = await ProductModel.create({ ...input.parse(req.body), seller: req.user!.id });
  await logLine('audit.jsonl', {
    action: 'product.create',
    user: req.user!.id,
    product: data._id.toString(),
  });
  res.status(201).json({ data });
});
async function update(req: import('express').Request, res: import('express').Response) {
  const body = input.partial().parse(req.body);
  const data = await ProductModel.findOneAndUpdate(
    { _id: getId(req.params.id), archived: false },
    { $set: body },
    { returnDocument: 'after', runValidators: true },
  );
  assertFound(data, 'Product not found');
  await logLine('audit.jsonl', {
    action: 'product.update',
    user: req.user!.id,
    product: data._id.toString(),
  });
  res.json({ data });
}
router.patch('/:id', requireAuth, requireAdmin, update);
router.put('/:id', requireAuth, requireAdmin, update);
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const data = await ProductModel.findOneAndUpdate(
    { _id: getId(req.params.id), archived: false },
    { $set: { archived: true } },
    { returnDocument: 'after' },
  );
  assertFound(data, 'Product not found');
  await logLine('audit.jsonl', {
    action: 'product.archive',
    user: req.user!.id,
    product: data._id.toString(),
  });
  res.json({ data: { message: 'Product removed from catalog' } });
});
export default router;
