'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Package,
  NotebookPen,
  Wallet,
  ArrowUpRight,
  ArrowRight,
  Boxes,
  Users,
} from 'lucide-react';
import { money, type Order } from '@campuscart/shared';
import { api } from '@/lib/api';
import { useApp } from './providers';
import { PageHeading, Protected, Loading, ErrorState } from './ui';
interface Stats {
  products: number;
  orders: number;
  notes: number;
  users: number;
  revenue: number;
  recentOrders: Order[];
  categories: { _id: string; count: number; stock: number }[];
}
function Dashboard() {
  const { user } = useApp();
  const [stats, setStats] = useState<Stats | null>(null),
    [error, setError] = useState('');
  const load = useCallback(async () => {
    setError('');
    try {
      setStats((await api<Stats>('/dashboard')).data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load dashboard');
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const admin = user?.role === 'admin';
  return (
    <div className="page">
      <PageHeading
        eyebrow="YOUR CAMPUS, AT A GLANCE"
        title={`A little overview, ${user?.name.split(' ')[0]}.`}
        description={
          admin
            ? 'The latest on your collection, community, and campus pickups.'
            : 'Your finds, your plans, and everything coming up.'
        }
        action={
          <Link href="/" className="button secondary">
            Explore marketplace
            <ArrowUpRight size={16} />
          </Link>
        }
      />
      {error ? (
        <ErrorState message={error} retry={load} />
      ) : !stats ? (
        <Loading />
      ) : (
        <>
          <div className="stats-grid">
            {[
              {
                label: 'Campus finds',
                value: stats.products,
                icon: ShoppingBag,
                caption: 'Available in the collection',
              },
              {
                label: admin ? 'Total orders' : 'Your orders',
                value: stats.orders,
                icon: Package,
                caption: 'Across all pickup points',
              },
              {
                label: admin ? 'Community members' : 'Active notes',
                value: admin ? stats.users : stats.notes,
                icon: admin ? Users : NotebookPen,
                caption: admin ? 'Registered on CampusCart' : 'A little space for your ideas',
              },
              {
                label: admin ? 'Order value' : 'Your order value',
                value: money(stats.revenue),
                icon: Wallet,
                caption: 'Excludes cancelled orders',
              },
            ].map((s) => (
              <div className="panel stat-card" key={s.label}>
                <span>
                  <b>{s.label}</b>
                  <s.icon size={20} />
                </span>
                <strong>{s.value}</strong>
                <small>{s.caption}</small>
              </div>
            ))}
          </div>
          <div className="dashboard-grid">
            <section className="panel">
              <div className="panel-title">
                <h2>Recent orders</h2>
                <Link href="/orders" className="text-link">
                  View all
                  <ArrowUpRight size={15} />
                </Link>
              </div>
              {stats.recentOrders.length ? (
                <div className="recent-orders">
                  {stats.recentOrders.map((o) => (
                    <Link href="/orders" key={o._id}>
                      <span className="recent-order-icon">
                        <Package size={20} />
                      </span>
                      <div>
                        <strong>{o.reference}</strong>
                        <small>{new Date(o.createdAt).toLocaleDateString('en-PK')}</small>
                      </div>
                      <span className={`badge status-${o.status}`}>{o.status}</span>
                      <b>{money(o.total)}</b>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="dashboard-empty">
                  <Package size={35} />
                  <h3>A good find is a good start.</h3>
                  <p>Your first order will show up right here.</p>
                  <Link href="/" className="text-link">
                    Find your next essential
                    <ArrowRight size={16} />
                  </Link>
                </div>
              )}
            </section>
            <section className="panel">
              <div className="panel-title">
                <h2>The collection</h2>
                <Boxes size={20} />
              </div>
              <div className="category-bars">
                {stats.categories.map((c) => (
                  <div key={c._id}>
                    <div>
                      <span>{c._id}</span>
                      <b>{c.count} finds</b>
                    </div>
                    <div className="bar-track">
                      <span
                        style={{
                          width: `${(c.count / Math.max(...stats.categories.map((x) => x.count))) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <section className="dashboard-callout">
            <NotebookPen size={34} />
            <div>
              <h2>Clear mind. Better days.</h2>
              <p>Keep your tasks, revision notes, and next big idea together.</p>
            </div>
            <Link href="/notes" className="button secondary">
              Open study notes
              <ArrowUpRight size={16} />
            </Link>
          </section>
        </>
      )}
    </div>
  );
}
export function DashboardPage() {
  return (
    <Protected>
      <Dashboard />
    </Protected>
  );
}
