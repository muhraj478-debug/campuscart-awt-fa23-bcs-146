import { Router } from 'express';
import { z } from 'zod';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { subtotal } from '@campuscart/shared';
import { CartModel, OrderModel, ProductModel } from '../models.js';
import { requireAuth } from '../middleware.js';
import { AppError, assertFound, getId, logLine } from '../utils.js';
const router = Router();
router.use(requireAuth);
router.get('/', async (req, res) => {
  const filter = req.user!.role === 'admin' ? {} : { user: req.user!.id };
  const data = await OrderModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(200)
    .populate('user', 'name email');
  res.json({ data });
});
router.post('/', async (req, res) => {
  const body = z
    .object({
      pickup: z.enum([
        'Main campus · Student Center',
        'Library · Ground floor',
        'Hostel · Reception',
      ]),
    })
    .strict()
    .parse(req.body);
  const key = z.uuid().parse(req.headers['idempotency-key']);
  const user = req.user!.id;
  const existing = await OrderModel.findOne({ user, checkoutKey: key });
  if (existing) return res.json({ data: existing });
  let result: InstanceType<typeof OrderModel> | undefined;
  try {
    await mongoose.connection.transaction(async (session) => {
      const duplicate = await OrderModel.findOne({ user, checkoutKey: key }).session(session);
      if (duplicate) {
        result = duplicate;
        return;
      }
      const cart = await CartModel.findOne({ user }).session(session);
      if (!cart?.items.length) throw new AppError(400, 'Your cart is empty');
      const items: {
        product: mongoose.Types.ObjectId;
        name: string;
        price: number;
        quantity: number;
        image: string;
      }[] = [];
      // Sequential writes inside a transaction keep stock and the order consistent.
      for (const item of cart.items) {
        const product = await ProductModel.findOneAndUpdate(
          { _id: item.product, archived: false, quantity: { $gte: item.quantity } },
          { $inc: { quantity: -item.quantity } },
          { returnDocument: 'after', session },
        );
        if (!product)
          throw new AppError(
            409,
            'An item is no longer available in the requested quantity. Update your cart.',
          );
        items.push({
          product: product._id,
          name: product.name,
          price: product.price,
          quantity: item.quantity,
          image: product.image,
        });
      }
      const [order] = await OrderModel.create(
        [
          {
            reference: `CC-${randomBytes(4).toString('hex').toUpperCase()}`,
            user,
            checkoutKey: key,
            items,
            total: subtotal(items),
            pickup: body.pickup,
            status: 'placed',
          },
        ],
        { session },
      );
      result = order;
      cart.items.splice(0);
      await cart.save({ session });
    });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      const duplicate = await OrderModel.findOne({ user, checkoutKey: key });
      if (duplicate) return res.json({ data: duplicate });
    }
    throw error;
  }
  assertFound(result);
  await logLine('audit.jsonl', { action: 'order.create', user, order: result._id.toString() });
  res.status(201).json({ data: result });
});
router.patch('/:id', async (req, res) => {
  const { status } = z
    .object({ status: z.enum(['ready', 'completed', 'cancelled']) })
    .strict()
    .parse(req.body);
  let data: InstanceType<typeof OrderModel> | undefined;
  await mongoose.connection.transaction(async (session) => {
    const order = await OrderModel.findById(getId(req.params.id)).session(session);
    assertFound(order, 'Order not found');
    if (req.user!.role !== 'admin' && order.user.toString() !== req.user!.id)
      throw new AppError(404, 'Order not found');
    if (req.user!.role !== 'admin' && (status !== 'cancelled' || order.status !== 'placed'))
      throw new AppError(403, 'You can only cancel an order before it is ready');
    const allowed: Record<string, string[]> = {
      placed: ['ready', 'cancelled'],
      ready: ['completed', 'cancelled'],
      completed: [],
      cancelled: [],
    };
    if (!allowed[order.status].includes(status))
      throw new AppError(409, 'That order status change is not allowed');
    if (status === 'cancelled') {
      for (const item of order.items)
        await ProductModel.updateOne(
          { _id: item.product },
          { $inc: { quantity: item.quantity } },
          { session },
        );
    }
    order.status = status;
    await order.save({ session });
    data = order;
  });
  await logLine('audit.jsonl', {
    action: `order.${status}`,
    user: req.user!.id,
    order: getId(req.params.id),
  });
  res.json({ data });
});
export default router;
