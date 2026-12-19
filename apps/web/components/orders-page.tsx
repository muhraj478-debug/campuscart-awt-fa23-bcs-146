'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Package, MapPin, ArrowRight } from 'lucide-react';
import { money, type Order, type OrderStatus } from '@campuscart/shared';
import { api, json } from '@/lib/api';
import { useApp } from './providers';
import { PageHeading, Protected, ErrorState, Loading, EmptyState, Modal } from './ui';
function Orders() {
  const { user, notify } = useApp();
  const [orders, setOrders] = useState<Order[]>([]),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [filter, setFilter] = useState('all'),
    [cancel, setCancel] = useState<Order | null>(null);
  const load = useCallback(async () => {
    setError('');
    try {
      setOrders((await api<Order[]>('/orders')).data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load orders');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function status(order: Order, value: OrderStatus) {
    setBusy(true);
    try {
      await api(`/orders/${order._id}`, { method: 'PATCH', body: json({ status: value }) });
      notify(`Order ${order.reference} updated`);
      setCancel(null);
      await load();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page">
      <PageHeading
        eyebrow="FROM CART TO CAMPUS"
        title={user?.role === 'admin' ? 'Campus orders.' : 'Your next good things.'}
        description={
          user?.role === 'admin'
            ? 'Prepare pickups and keep the campus collection moving.'
            : 'A little overview of everything you’ve picked out.'
        }
      />
      <div className="category-tabs order-tabs">
        {['all', 'placed', 'ready', 'completed', 'cancelled'].map((s) => (
          <button key={s} className={s === filter ? 'active' : ''} onClick={() => setFilter(s)}>
            {s === 'all' ? 'All orders' : s[0].toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>
      {error ? (
        <ErrorState message={error} retry={load} />
      ) : loading ? (
        <Loading />
      ) : !orders.filter((o) => filter === 'all' || o.status === filter).length ? (
        <EmptyState
          icon={<Package />}
          title="A fresh start."
          description={
            filter === 'all'
              ? 'Your orders will appear here after checkout.'
              : 'There are no orders with this status.'
          }
          action={
            <Link href="/" className="button">
              Explore the collection
              <ArrowRight size={16} />
            </Link>
          }
        />
      ) : (
        <div className="order-list">
          {orders
            .filter((o) => filter === 'all' || o.status === filter)
            .map((order) => (
              <article className="panel order-card" key={order._id}>
                <div className="order-card-header">
                  <div>
                    <span className="eyebrow">{order.reference}</span>
                    <p>
                      {new Date(order.createdAt).toLocaleString('en-PK', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                      {user?.role === 'admin' &&
                        typeof order.user !== 'string' &&
                        ` · ${order.user.name}`}
                    </p>
                  </div>
                  <span className={`badge status-${order.status}`}>
                    {order.status === 'placed'
                      ? 'Order placed'
                      : order.status === 'ready'
                        ? 'Ready for pickup'
                        : order.status[0].toUpperCase() + order.status.slice(1)}
                  </span>
                </div>
                <div className="order-products">
                  {order.items.map((i, index) => (
                    <div key={`${i.product}-${index}`}>
                      <img src={i.image} alt={i.name} />
                      <span>
                        <strong>{i.name}</strong>
                        <small>
                          Qty {i.quantity} · {money(i.price)} each
                        </small>
                      </span>
                      <b>{money(i.price * i.quantity)}</b>
                    </div>
                  ))}
                </div>
                <div className="order-card-footer">
                  <span>
                    <MapPin size={16} />
                    {order.pickup}
                  </span>
                  <div>
                    <strong>{money(order.total)}</strong>
                    {order.status === 'placed' && user?.role === 'admin' && (
                      <button
                        disabled={busy}
                        className="button small"
                        onClick={() => status(order, 'ready')}
                      >
                        Mark ready
                      </button>
                    )}
                    {order.status === 'ready' && user?.role === 'admin' && (
                      <button
                        disabled={busy}
                        className="button small"
                        onClick={() => status(order, 'completed')}
                      >
                        Complete pickup
                      </button>
                    )}
                    {(order.status === 'placed' ||
                      (order.status === 'ready' && user?.role === 'admin')) && (
                      <button
                        disabled={busy}
                        className="text-link danger"
                        onClick={() => setCancel(order)}
                      >
                        Cancel order
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
        </div>
      )}
      {cancel && (
        <Modal title="Cancel this order?" onClose={() => setCancel(null)}>
          <p className="modal-description">
            The items in {cancel.reference} will return to the available stock.
          </p>
          <div className="form-actions">
            <button className="button secondary" onClick={() => setCancel(null)}>
              Keep order
            </button>
            <button
              disabled={busy}
              className="button danger-button"
              onClick={() => status(cancel, 'cancelled')}
            >
              {busy ? 'Cancelling…' : 'Cancel order'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function OrdersPage() {
  return (
    <Protected>
      <Orders />
    </Protected>
  );
}
