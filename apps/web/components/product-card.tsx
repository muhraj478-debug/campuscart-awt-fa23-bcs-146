'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, ArrowUpRight, Loader2 } from 'lucide-react';
import { useState, memo } from 'react';
import { money, type Product } from '@campuscart/shared';
import { useApp } from './providers';
export const ProductCard = memo(function ProductCard({ product }: { product: Product }) {
  const { user, addToCart } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <article className="product-card">
      <Link
        href={`/products/${product._id}`}
        className={`product-image category-${product.category.toLowerCase()}`}
        aria-label={`View ${product.name}`}
      >
        <img src={product.image} alt={product.name} width={400} height={320} />
        {product.featured && <span className="product-tag">CAMPUS PICK</span>}
        {!product.inStock && <span className="product-tag sold-out">OUT OF STOCK</span>}
        <span className="product-view">
          <ArrowUpRight size={18} />
        </span>
      </Link>
      <div className="product-info">
        <span className="product-category">{product.category}</span>
        <h3>
          <Link href={`/products/${product._id}`}>{product.name}</Link>
        </h3>
        <p>{product.description}</p>
        <div className="product-bottom">
          <strong>{money(product.price)}</strong>
          <button
            className="add-button"
            disabled={!product.inStock || busy}
            aria-label={`Add ${product.name} to cart`}
            onClick={async () => {
              if (!user) {
                router.push(`/login?next=${encodeURIComponent(`/products/${product._id}`)}`);
                return;
              }
              setBusy(true);
              await addToCart(product);
              setBusy(false);
            }}
          >
            {busy ? <Loader2 className="spin" size={18} /> : <Plus size={20} />}
          </button>
        </div>
      </div>
    </article>
  );
});
