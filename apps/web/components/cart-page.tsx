'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingCart, Trash2, Minus, Plus, ArrowRight, MapPin, ShieldCheck } from 'lucide-react';
import { money, subtotal } from '@campuscart/shared';
import { api, json } from '@/lib/api';
import { useApp } from './providers';
import { Protected, PageHeading, EmptyState, BackLink } from './ui';
function Cart() {
  const { cart, refreshCart, notify } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [pickup, setPickup] = useState('Main campus · Student Center'),
    [error, setError] = useState('');
  const [checkoutKey, setCheckoutKey] = useState('');
  const unavailable = cart.some((i) => !i.product.inStock || i.quantity > i.product.quantity);
  const total = useMemo(
    () => subtotal(cart.map((i) => ({ price: i.product.price, quantity: i.quantity }))),
    [cart],
  );
  async function quantity(id: string, value: number) {
    setBusy(true);
    setError('');
    try {
      if (value === 0) await api(`/cart/${id}`, { method: 'DELETE' });
      else await api('/cart', { method: 'PUT', body: json({ productId: id, quantity: value }) });
      setCheckoutKey('');
      await refreshCart();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update cart');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page">
      <BackLink />
      <PageHeading
        eyebrow="YOUR GOOD FINDS"
        title="A cart full of possibilities."
        description={`${cart.reduce((sum, i) => sum + i.quantity, 0)} items, ready for their next chapter.`}
      />
      {!cart.length ? (
        <EmptyState
          icon={<ShoppingCart />}
          title="Room for a good find."
          description="Your cart is empty. Explore the campus collection to get started."
          action={
            <Link href="/" className="button">
              Explore marketplace
              <ArrowRight size={17} />
            </Link>
          }
        />
      ) : (
        <div className="checkout-grid">
          <div className="panel cart-items">
            {cart.map((item) => (
              <article className="cart-item" key={item.product._id}>
                <Link
                  href={`/products/${item.product._id}`}
                  className={`cart-image category-${item.product.category.toLowerCase()}`}
                >
                  <img src={item.product.image} alt={item.product.name} />
                </Link>
                <div className="cart-item-info">
                  <span className="product-category">{item.product.category}</span>
                  <h3>
                    <Link href={`/products/${item.product._id}`}>{item.product.name}</Link>
                  </h3>
                  <p>{money(item.product.price)} each</p>
                  {(!item.product.inStock || item.quantity > item.product.quantity) && (
                    <small className="danger">
                      This quantity is unavailable. Update or remove this item.
                    </small>
                  )}
                  <div className="quantity-control">
                    <button
                      disabled={busy}
                      aria-label={`Decrease quantity of ${item.product.name}`}
                      onClick={() => quantity(item.product._id, item.quantity - 1)}
                    >
                      <Minus size={14} />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      disabled={
                        busy ||
                        !item.product.inStock ||
                        item.quantity >= 20 ||
                        item.quantity >= item.product.quantity
                      }
                      aria-label={`Increase quantity of ${item.product.name}`}
                      onClick={() => quantity(item.product._id, item.quantity + 1)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <div className="cart-item-end">
                  <strong>{money(item.product.price * item.quantity)}</strong>
                  <button
                    disabled={busy}
                    className="icon-button danger"
                    aria-label={`Remove ${item.product.name}`}
                    onClick={() => quantity(item.product._id, 0)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </article>
            ))}
          </div>
          <aside className="panel checkout-summary">
            <h2>The little details.</h2>
            <p className="muted">Choose where to collect your finds.</p>
            <label>
              <MapPin size={16} /> Campus pickup
              <select
                aria-label="Campus pickup"
                value={pickup}
                onChange={(e) => {
                  setPickup(e.target.value);
                  setCheckoutKey('');
                }}
              >
                <option>Main campus · Student Center</option>
                <option>Library · Ground floor</option>
                <option>Hostel · Reception</option>
              </select>
            </label>
            <div className="summary-row">
              <span>Subtotal</span>
              <strong>{money(total)}</strong>
            </div>
            <div className="summary-row">
              <span>Pickup fee</span>
              <span className="green-text">Always free</span>
            </div>
            <div className="summary-row total">
              <span>Total</span>
              <strong>{money(total)}</strong>
            </div>
            {unavailable && (
              <p className="form-error">
                Some items are unavailable. Update your cart before placing an order.
              </p>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="button full"
              disabled={busy || unavailable}
              onClick={async () => {
                setBusy(true);
                setError('');
                const key = checkoutKey || crypto.randomUUID();
                setCheckoutKey(key);
                try {
                  await api('/orders', {
                    method: 'POST',
                    headers: { 'Idempotency-Key': key },
                    body: json({ pickup }),
                  });
                  await refreshCart();
                  notify('Order placed! You can follow its progress in My orders.');
                  router.push('/orders');
                } catch (e) {
                  setError(e instanceof Error ? e.message : 'Could not place order');
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? 'Please wait…' : 'Place pickup order'}
              <ArrowRight size={17} />
            </button>
            <p className="checkout-note">
              <ShieldCheck size={15} /> Pay at pickup. No online payment.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
export function CartPage() {
  return (
    <Protected>
      <Cart />
    </Protected>
  );
}
