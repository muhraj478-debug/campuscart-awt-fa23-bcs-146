import mongoose, { Schema } from 'mongoose';
import { categories } from '@campuscart/shared';
const options = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      delete ret.__v;
      delete ret.id;
      delete ret.password;
      return ret;
    },
  },
};
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['student', 'admin'], default: 'student', required: true },
  },
  options,
);
const productSchema = new Schema(
  {
    seedKey: { type: String, unique: true, sparse: true, select: false },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 2000 },
    price: { type: Number, required: true, min: 1, max: 1000000 },
    category: { type: String, enum: categories, required: true },
    quantity: { type: Number, required: true, min: 0, max: 10000, validate: Number.isInteger },
    image: { type: String, required: true },
    featured: { type: Boolean, default: false },
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    archived: { type: Boolean, default: false },
  },
  options,
);
productSchema.virtual('inStock').get(function (this: { quantity: number; archived: boolean }) {
  return this.quantity > 0 && !this.archived;
});
productSchema.index({ archived: 1, category: 1, createdAt: -1 });
const itemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1, max: 20, validate: Number.isInteger },
  },
  { _id: false },
);
const cartSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: { type: [itemSchema], default: [] },
  },
  { timestamps: true },
);
const orderSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    checkoutKey: { type: String, required: true },
    items: [
      {
        product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
        image: String,
      },
    ],
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['placed', 'ready', 'completed', 'cancelled'],
      default: 'placed',
      required: true,
    },
    pickup: { type: String, required: true },
  },
  options,
);
orderSchema.index({ user: 1, checkoutKey: 1 }, { unique: true });
orderSchema.index({ user: 1, createdAt: -1 });
const noteSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, maxlength: 120 },
    content: { type: String, default: '', maxlength: 10000 },
    completed: { type: Boolean, default: false },
  },
  options,
);
noteSchema.index({ user: 1, updatedAt: -1 });
const sessionSchema = new Schema(
  {
    jti: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const UserModel = mongoose.model('User', userSchema);
export const ProductModel = mongoose.model('Product', productSchema);
export const CartModel = mongoose.model('Cart', cartSchema);
export const OrderModel = mongoose.model('Order', orderSchema);
export const NoteModel = mongoose.model('Note', noteSchema);
export const SessionModel = mongoose.model('Session', sessionSchema);
export async function initModels() {
  await Promise.all([
    UserModel.init(),
    ProductModel.init(),
    CartModel.init(),
    OrderModel.init(),
    NoteModel.init(),
    SessionModel.init(),
  ]);
}
