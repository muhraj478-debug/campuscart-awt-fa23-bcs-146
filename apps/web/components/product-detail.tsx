'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, ShieldCheck, Plus, PackageCheck } from 'lucide-react';
import { money, type Product } from '@campuscart/shared';
import { api } from '@/lib/api';
import { useApp } from './providers';
import { Loading, ErrorState, BackLink } from './ui';
export function ProductDetail({ id }: { id: string }) {
  const [product, setProduct] = useState<Product | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const { user, addToCart } = useApp();
  const router = useRouter();
  useEffect(() => {
    const c = new AbortController();
    api<Product>(`/products/${id}`, { signal: c.signal })
      .then((r) => setProduct(r.data))
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [id]);
  if (error)
    return (
      <div className="page">
        <BackLink />
        <ErrorState message={error} />
      </div>
    );
  if (!product) return <Loading />;
  return (
    <div className="page">
      <BackLink />
      <div className="detail-grid">
        <div className={`detail-image category-${product.category.toLowerCase()}`}>
          <img src={product.image} alt={product.name} />
        </div>
        <div className="detail-copy">
          <span className="eyebrow">{product.category} / CAMPUS COLLECTION</span>
          <h1>{product.name}</h1>
          <div className="detail-price">{money(product.price)}</div>
          <p>{product.description}</p>
          <span className={`badge ${product.inStock ? 'green' : 'neutral'}`}>
            {product.inStock ? `${product.quantity} available` : 'Currently out of stock'}
          </span>
          <button
            className="button full"
            disabled={!product.inStock || busy}
            onClick={async () => {
              if (!user) {
                router.push(`/login?next=/products/${id}`);
                return;
              }
              setBusy(true);
              await addToCart(product);
              setBusy(false);
            }}
          >
            <Plus size={19} />
            {busy ? 'Adding…' : 'Add to cart'}
          </button>
          <div className="detail-perks">
            <span>
              <MapPin size={20} />
              <div>
                <b>Pickup that fits your day</b>
                <small>Choose a campus pickup point at checkout</small>
              </div>
            </span>
            <span>
              <ShieldCheck size={20} />
              <div>
                <b>Keep it simple</b>
                <small>Pay at pickup. No online payment required.</small>
              </div>
            </span>
            <span>
              <PackageCheck size={20} />
              <div>
                <b>From {product.seller?.name || 'CampusCart'}</b>
                <small>Part of our campus collection</small>
              </div>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
