'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Download, Pencil, Trash2, Search, Boxes } from 'lucide-react';
import { categories, money, type Product } from '@campuscart/shared';
import { api, json } from '@/lib/api';
import { useApp } from './providers';
import { PageHeading, Protected, Modal, Loading, ErrorState, EmptyState } from './ui';
const images = [
  'headphones',
  'keyboard',
  'books',
  'notebook',
  'backpack',
  'bottle',
  'hoodie',
  'coffee',
  'calculator',
];
const fresh = {
  name: '',
  description: '',
  price: '',
  quantity: '',
  category: 'Electronics',
  image: '/products/headphones.svg',
  featured: false,
};
function Admin() {
  const { notify } = useApp();
  const [products, setProducts] = useState<Product[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [q, setQ] = useState(''),
    [editing, setEditing] = useState<Product | 'new' | null>(null),
    [deleting, setDeleting] = useState<Product | null>(null),
    [form, setForm] = useState(fresh),
    [busy, setBusy] = useState(false),
    [formError, setFormError] = useState('');
  const load = useCallback(async () => {
    setError('');
    try {
      setProducts((await api<Product[]>('/products?limit=100')).data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load inventory');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    setFormError('');
    if (editing)
      setForm(
        editing === 'new'
          ? fresh
          : {
              name: editing.name,
              description: editing.description,
              price: String(editing.price),
              quantity: String(editing.quantity),
              category: editing.category,
              image: editing.image,
              featured: editing.featured,
            },
      );
  }, [editing]);
  const filtered = useMemo(
    () =>
      products.filter((p) => (p.name + ' ' + p.category).toLowerCase().includes(q.toLowerCase())),
    [products, q],
  );
  return (
    <div className="page">
      <PageHeading
        eyebrow="BEHIND THE COLLECTION"
        title="Keep good things coming."
        description="Add campus finds, adjust stock, and make the collection your own."
        action={
          <div className="heading-actions">
            <a className="button secondary" href="/api/dashboard/inventory.csv">
              <Download size={16} />
              Export CSV
            </a>
            <button className="button" onClick={() => setEditing('new')}>
              <Plus size={17} />
              Add product
            </button>
          </div>
        }
      />
      <div className="inventory-summary">
        <span>
          <b>{products.length}</b> campus finds
        </span>
        <span>
          <b>{products.reduce((s, p) => s + p.quantity, 0)}</b> items in stock
        </span>
        <span>
          <b>{products.filter((p) => !p.inStock).length}</b> sold out
        </span>
      </div>
      <div className="panel inventory-panel">
        <div className="inventory-toolbar">
          <h2>Your collection</h2>
          <label className="search-field">
            <Search size={17} />
            <input
              type="search"
              aria-label="Search inventory"
              placeholder="Search inventory…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
        </div>
        {error ? (
          <ErrorState message={error} retry={load} />
        ) : loading ? (
          <Loading />
        ) : !filtered.length ? (
          <EmptyState
            icon={<Boxes />}
            title="No products found"
            description="Try another search or add a new campus find."
          />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="inventory-product">
                        <img src={p.image} alt="" />
                        <span>
                          <strong>{p.name}</strong>
                          <small>{p.featured ? 'Campus pick' : 'Standard listing'}</small>
                        </span>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td className="nowrap">{money(p.price)}</td>
                    <td>{p.quantity}</td>
                    <td>
                      <span className={`badge ${p.inStock ? 'green' : 'neutral'}`}>
                        {p.inStock ? 'In stock' : 'Sold out'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          aria-label={`Edit ${p.name}`}
                          className="icon-button"
                          onClick={() => setEditing(p)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          aria-label={`Remove ${p.name}`}
                          className="icon-button danger"
                          onClick={() => setDeleting(p)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {editing && (
        <Modal
          title={editing === 'new' ? 'Add a campus find.' : 'Update this find.'}
          onClose={() => setEditing(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setFormError('');
              try {
                await api(editing === 'new' ? '/products' : `/products/${editing._id}`, {
                  method: editing === 'new' ? 'POST' : 'PATCH',
                  body: json({
                    ...form,
                    price: Number(form.price),
                    quantity: Number(form.quantity),
                  }),
                });
                setEditing(null);
                notify('Product saved');
                await load();
              } catch (e) {
                setFormError(e instanceof Error ? e.message : 'Save failed');
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Product name
              <input
                autoFocus
                required
                minLength={3}
                maxLength={120}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              Description
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </label>
            <div className="form-grid">
              <label>
                Price (PKR)
                <input
                  type="number"
                  min="1"
                  max="1000000"
                  step="0.01"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </label>
              <label>
                Stock quantity
                <input
                  type="number"
                  min="0"
                  max="10000"
                  step="1"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </label>
              <label>
                Category
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Illustration
                <select
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                >
                  {images.map((i) => (
                    <option value={`/products/${i}.svg`} key={i}>
                      {i[0].toUpperCase() + i.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              />
              Feature as a campus pick
            </label>
            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}
            <div className="form-actions">
              <button type="button" className="button secondary" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="button" disabled={busy}>
                {busy ? 'Saving…' : 'Save product'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal title="Remove this campus find?" onClose={() => setDeleting(null)}>
          <p className="modal-description">
            “{deleting.name}” will leave the marketplace. Existing order records will be kept.
          </p>
          <div className="form-actions">
            <button className="button secondary" onClick={() => setDeleting(null)}>
              Keep product
            </button>
            <button
              className="button danger-button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api(`/products/${deleting._id}`, { method: 'DELETE' });
                  setDeleting(null);
                  notify('Product removed');
                  await load();
                } catch (e) {
                  notify(e instanceof Error ? e.message : 'Removal failed');
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? 'Removing…' : 'Remove product'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function AdminPage() {
  return (
    <Protected admin>
      <Admin />
    </Protected>
  );
}
