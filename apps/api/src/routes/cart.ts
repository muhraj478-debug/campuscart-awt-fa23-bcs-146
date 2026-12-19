import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { CartModel, ProductModel } from '../models.js';
import { requireAuth } from '../middleware.js';
import { AppError, assertFound, getId, objectId } from '../utils.js';
const router = Router();
router.use(requireAuth);
async function getCart(user: string) {
  return await CartModel.findOne({ user }).populate({ path: 'items.product' });
}
router.get('/', async (req, res) => {
  const cart = await getCart(req.user!.id);
  res.json({ data: cart?.items.filter((i) => i.product) || [] });
});
router.put('/', async (req, res) => {
  const body = z
    .object({ productId: objectId, quantity: z.number().int().min(1).max(20) })
    .strict()
    .parse(req.body);
  const product = await ProductModel.findOne({ _id: body.productId, archived: false });
  assertFound(product, 'Product not found');
  if (product.quantity < body.quantity)
    throw new AppError(409, 'Requested quantity is not in stock');
  // Initialize once, then use a transaction for concurrent cart edits.
  try {
    await CartModel.updateOne(
      { user: req.user!.id },
      { $setOnInsert: { items: [] } },
      { upsert: true },
    );
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
  }
  await mongoose.connection.transaction(async (session) => {
    const cart = await CartModel.findOne({ user: req.user!.id }).session(session);
    assertFound(cart);
    const existing = cart.items.find((i) => i.product.toString() === body.productId);
    if (existing) existing.quantity = body.quantity;
    else {
      if (cart.items.length >= 50) throw new AppError(400, 'Cart supports up to 50 products');
      cart.items.push({
        product: new mongoose.Types.ObjectId(body.productId),
        quantity: body.quantity,
      });
    }
    await cart.save({ session });
  });
  res.json({ data: (await getCart(req.user!.id))?.items.filter((i) => i.product) || [] });
});
router.delete('/:id', async (req, res) => {
  await CartModel.updateOne(
    { user: req.user!.id },
    { $pull: { items: { product: getId(req.params.id) } } },
  );
  res.json({ data: (await getCart(req.user!.id))?.items.filter((i) => i.product) || [] });
});
export default router;
