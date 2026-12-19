import { Router } from 'express';
import { ProductModel, OrderModel, NoteModel, UserModel } from '../models.js';
import { requireAuth, requireAdmin } from '../middleware.js';
import { csvCell } from '../utils.js';
const router = Router();
router.use(requireAuth);
router.get('/', async (req, res) => {
  const admin = req.user!.role === 'admin';
  const orders = admin ? {} : { user: req.user!.id };
  const [products, orderCount, notes, users, recentOrders, categories, revenue] = await Promise.all(
    [
      ProductModel.countDocuments({ archived: false }),
      OrderModel.countDocuments(orders),
      NoteModel.countDocuments({ user: req.user!.id, completed: false }),
      admin ? UserModel.countDocuments() : Promise.resolve(0),
      OrderModel.find(orders).sort({ createdAt: -1 }).limit(5).populate('user', 'name'),
      ProductModel.aggregate([
        { $match: { archived: false } },
        { $group: { _id: '$category', count: { $sum: 1 }, stock: { $sum: '$quantity' } } },
        { $sort: { _id: 1 } },
      ]),
      OrderModel.aggregate([
        {
          $match: {
            ...(admin
              ? {}
              : { user: new (await import('mongoose')).default.Types.ObjectId(req.user!.id) }),
            status: { $ne: 'cancelled' },
          },
        },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
    ],
  );
  res.json({
    data: {
      products,
      orders: orderCount,
      notes,
      users,
      revenue: revenue[0]?.total || 0,
      recentOrders,
      categories,
    },
  });
});
router.get('/inventory.csv', requireAdmin, async (_req, res) => {
  const products = await ProductModel.find({ archived: false }).sort({ name: 1 });
  const csv = [
    'Name,Category,Price (PKR),Quantity,In stock',
    ...products.map((p) =>
      [p.name, p.category, p.price, p.quantity, p.quantity > 0].map(csvCell).join(','),
    ),
  ].join('\r\n');
  res
    .set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="campuscart-inventory.csv"',
    })
    .send(csv);
});
export default router;
