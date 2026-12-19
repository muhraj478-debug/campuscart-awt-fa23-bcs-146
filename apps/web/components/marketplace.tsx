'use client';
import { useCallback, useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  ArrowUpRight,
  SlidersHorizontal,
  ArrowRight,
  PackageCheck,
  MapPin,
  Recycle,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { categories, type Product } from '@campuscart/shared';
import { api } from '@/lib/api';
import { PageHeading, ErrorState, EmptyState } from './ui';
import { ProductCard } from './product-card';
function Catalog() {
  const params = useSearchParams();
  const [q, setQ] = useState(''),
    [category, setCategory] = useState(params.get('category') || ''),
    [sort, setSort] = useState('newest'),
    [maxPrice, setMaxPrice] = useState(''),
    [stock, setStock] = useState(false),
    [filters, setFilters] = useState(false),
    [page, setPage] = useState(1),
    [products, setProducts] = useState<Product[]>([]),
    [meta, setMeta] = useState({ total: 0, page: 1, pages: 0 }),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    setCategory(params.get('category') || '');
    setPage(1);
  }, [params]);
  const retry = useCallback(() => setRefresh((v) => v + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const query = new URLSearchParams({ q, sort, page: String(page), limit: '12' });
        if (category) query.set('category', category);
        if (maxPrice) query.set('maxPrice', maxPrice);
        if (stock) query.set('inStock', 'true');
        const result = await api<Product[]>(`/products?${query}`, { signal: controller.signal });
        setProducts(result.data);
        if (result.meta) setMeta(result.meta);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : 'Products could not be loaded');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, category, sort, maxPrice, stock, page, refresh]);
  function chooseCategory(value: string) {
    setCategory(value);
    setPage(1);
  }
  return (
    <div className="page marketplace-page">
      <PageHeading
        eyebrow="THE CAMPUS COLLECTION"
        title="Good finds. Better campus days."
        description="Everyday essentials, thoughtful prices. Right here on campus."
        action={
          <Link className="text-link" href="/labs">
            Meet the project <ArrowUpRight size={16} />
          </Link>
        }
      />
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-kicker">
            <span /> CURATED FOR CAMPUS LIFE
          </span>
          <h2>
            Your next chapter,
            <br />
            <em>for a little less.</em>
          </h2>
          <p>
            From lecture-hall essentials to your next favorite read.
            <br className="desktop-break" /> Discover things that make student life a little easier.
          </p>
          <a className="button" href="#collection">
            Explore the collection <ArrowRight size={17} />
          </a>
          <div className="hero-meta">
            <span className="mini-avatars">
              <i>MR</i>
              <i>AK</i>
              <i>SF</i>
            </span>
            <span>A marketplace for our campus community</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="art-note">
            <img src="/products/notebook.svg" alt="" />
          </div>
          <div className="art-headphones">
            <img src="/products/headphones.svg" alt="" />
          </div>
          <div className="art-label">
            <span className="art-star">✳</span>
            <span>
              LESS SPENDING.
              <br />
              MORE LIVING.
            </span>
          </div>
          <span className="hero-spark spark-one">✦</span>
          <span className="hero-spark spark-two">✧</span>
        </div>
      </section>
      <div className="benefits">
        <span>
          <PackageCheck size={18} />
          <b>Campus essentials</b>
          <small>All in one place</small>
        </span>
        <span>
          <MapPin size={18} />
          <b>Easy pickup</b>
          <small>Between your lectures</small>
        </span>
        <span>
          <Recycle size={18} />
          <b>Thoughtful choices</b>
          <small>Good things, another chapter</small>
        </span>
      </div>
      <section id="collection" className="collection">
        <div className="section-heading">
          <h2>Find your everyday</h2>
          <span>{loading ? 'Discovering…' : `${meta.total} campus finds`}</span>
        </div>
        <div className="catalog-toolbar">
          <label className="search-field">
            <Search size={18} />
            <input
              type="search"
              aria-label="Search products"
              placeholder="Search for your next good find…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <div className="sort-controls">
            <button
              className={`button secondary filter-toggle ${filters ? 'selected' : ''}`}
              onClick={() => setFilters((v) => !v)}
              aria-expanded={filters}
            >
              <SlidersHorizontal size={16} />
              Filters{(stock || maxPrice) && <span className="filter-count">•</span>}
            </button>
            <label className="sort-label">
              <span>Sort by</span>
              <select
                value={sort}
                aria-label="Sort products"
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
              >
                <option value="newest">Newest first</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </label>
          </div>
        </div>
        {filters && (
          <div className="filter-panel">
            <label>
              Maximum price (PKR)
              <input
                aria-label="Maximum price"
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Any price"
              />
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={stock}
                onChange={(e) => {
                  setStock(e.target.checked);
                  setPage(1);
                }}
              />
              Only show in-stock items
            </label>
            <button
              className="text-link"
              onClick={() => {
                setMaxPrice('');
                setStock(false);
                setPage(1);
              }}
            >
              Reset filters
            </button>
          </div>
        )}
        <div className="category-tabs" aria-label="Product categories">
          {['', ...categories].map((c) => (
            <button
              key={c}
              className={category === c ? 'active' : ''}
              onClick={() => chooseCategory(c)}
              aria-pressed={category === c}
            >
              {c || 'All finds'}
              {c === '' && <span>{meta.total}</span>}
            </button>
          ))}
        </div>
        {error ? (
          <ErrorState message={error} retry={retry} />
        ) : loading ? (
          <div className="product-grid" aria-label="Loading products" aria-busy="true">
            {Array.from({ length: 8 }, (_, i) => (
              <div className="product-skeleton" key={i}>
                <div />
                <span />
                <span />
              </div>
            ))}
          </div>
        ) : !products.length ? (
          <EmptyState
            icon={<ShoppingBag />}
            title="No finds just yet"
            description="Try a different search or clear your filters."
            action={
              <button
                className="button secondary"
                onClick={() => {
                  setQ('');
                  setCategory('');
                  setMaxPrice('');
                  setStock(false);
                }}
              >
                Clear search
              </button>
            }
          />
        ) : (
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard product={p} key={p._id} />
            ))}
          </div>
        )}
        {meta.pages > 1 && (
          <div className="pagination">
            <button
              className="button secondary"
              disabled={page === 1 || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft size={16} />
              Previous
            </button>
            <span>
              Page {page} of {meta.pages}
            </span>
            <button
              className="button secondary"
              disabled={page === meta.pages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </section>
      <div className="bottom-note">
        <span>✳</span>
        <p>
          A small marketplace.
          <br />
          <strong>A little more possibility.</strong>
        </p>
        <Link href="/register">
          Make yourself at home <ArrowUpRight size={17} />
        </Link>
      </div>
    </div>
  );
}
export function Marketplace() {
  return (
    <Suspense fallback={<div className="loading">Loading marketplace…</div>}>
      <Catalog />
    </Suspense>
  );
}
