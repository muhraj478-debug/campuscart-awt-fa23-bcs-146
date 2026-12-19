// Lab 12: interfaces, optional fields, unions, enums, generics, classes and guards.
export const categories = ['Electronics', 'Books', 'Stationery', 'Clothing', 'Food'] as const;
export type Category = (typeof categories)[number];
export enum Role {
  Student = 'student',
  Admin = 'admin',
}
export type OrderStatus = 'placed' | 'ready' | 'completed' | 'cancelled';
export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  createdAt?: string;
}
export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: Category;
  quantity: number;
  image: string;
  featured: boolean;
  inStock: boolean;
  seller?: Pick<User, '_id' | 'name'>;
  createdAt: string;
}
export interface CartItem {
  product: Product;
  quantity: number;
}
export interface OrderItem {
  product: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}
export interface Order {
  _id: string;
  reference: string;
  user: User | string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  pickup: string;
  createdAt: string;
}
export interface Note {
  _id: string;
  title: string;
  content: string;
  completed: boolean;
  updatedAt: string;
}
export interface ApiResponse<T> {
  data: T;
  meta?: { total: number; page: number; pages: number };
}
export interface InventoryItem {
  id: number;
  name: string;
  category: Category;
  quantity: number;
  price: number;
  description?: string;
}
export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && categories.includes(value as Category);
}
export function money(value: number): string {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}
export function subtotal<T extends { price: number; quantity: number }>(
  items: readonly T[],
): number {
  return items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100;
}
export class Inventory<T extends InventoryItem> {
  private items: T[] = [];
  addItem(item: T): boolean {
    if (
      this.items.some((i) => i.id === item.id) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 0 ||
      item.price < 0
    )
      return false;
    this.items.push({ ...item });
    return true;
  }
  getItemById(id: number): T | undefined {
    const item = this.items.find((i) => i.id === id);
    return item ? { ...item } : undefined;
  }
  updateItemQuantity(id: number, quantity: number): boolean {
    const item = this.items.find((i) => i.id === id);
    if (!item || !Number.isInteger(quantity) || quantity < 0) return false;
    item.quantity = quantity;
    return true;
  }
  removeItem(id: number): boolean {
    const index = this.items.findIndex((i) => i.id === id);
    if (index < 0) return false;
    this.items.splice(index, 1);
    return true;
  }
  listAllItems(): T[] {
    return this.items.map((i) => ({ ...i }));
  }
  listItemsByCategory(category: Category): T[] {
    return this.listAllItems().filter((i) => i.category === category);
  }
}
