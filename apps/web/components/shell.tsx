'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShoppingBag,
  LayoutGrid,
  Package,
  NotebookPen,
  BarChart3,
  Boxes,
  GraduationCap,
  ArrowUpRight,
  ShoppingCart,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  Code2,
  Leaf,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from './providers';
const links = [
  { href: '/', label: 'Marketplace', icon: LayoutGrid },
  { href: '/orders', label: 'My orders', icon: Package },
  { href: '/notes', label: 'Study notes', icon: NotebookPen },
  { href: '/dashboard', label: 'Overview', icon: BarChart3 },
];
export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(),
    router = useRouter();
  const { user, cart, loading, theme, toggleTheme, logout, notify } = useApp();
  const [mobile, setMobile] = useState(false);
  const page = pathname.startsWith('/products')
    ? 'Product details'
    : pathname.startsWith('/admin')
      ? 'Inventory'
      : pathname === '/cart'
        ? 'Your cart'
        : pathname === '/labs'
          ? 'Project guide'
          : links.find((l) => l.href === pathname)?.label || 'Your account';
  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      {mobile && (
        <button
          aria-label="Close navigation"
          className="sidebar-scrim"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? 'is-open' : ''}`}>
        <Link href="/" className="brand" onClick={() => setMobile(false)}>
          <span className="brand-icon">
            <ShoppingBag size={23} />
          </span>
          <span>
            CampusCart<small>GOOD FINDS. CAMPUS LIFE.</small>
          </span>
        </Link>
        <button
          className="mobile-close icon-button"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        >
          <X />
        </button>
        <div className="nav-label">YOUR WORKSPACE</div>
        <nav aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobile(false)}
              className={`nav-link ${pathname === href ? 'active' : ''}`}
            >
              <Icon size={19} />
              {label}
              {href === '/' && <span className="nav-dot" />}
            </Link>
          ))}
          {user?.role === 'admin' && (
            <Link
              href="/admin"
              onClick={() => setMobile(false)}
              className={`nav-link ${pathname === '/admin' ? 'active' : ''}`}
            >
              <Boxes size={19} />
              Manage inventory
            </Link>
          )}
        </nav>
        <div className="nav-label learn-label">EXPLORE THE PROJECT</div>
        <nav aria-label="Project navigation">
          <Link
            href="/labs"
            onClick={() => setMobile(false)}
            className={`nav-link ${pathname === '/labs' ? 'active' : ''}`}
          >
            <GraduationCap size={19} />
            Lab concepts<span className="mini-badge">13</span>
          </Link>
          <a href="/angular-lab/index.html" className="nav-link">
            <Code2 size={19} />
            Angular catalog
            <ArrowUpRight size={15} />
          </a>
        </nav>
        <div className="sidebar-bottom">
          <div className="campus-card">
            <span className="campus-card-icon">
              <Leaf size={20} />
            </span>
            <strong>A little more circular.</strong>
            <p>
              Find your essentials.
              <br />
              Give good things a second life.
            </p>
            <Link href="/?category=Books">
              Explore campus finds <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="sidebar-footer">
            <span className="status-dot" /> CSC337 · AWT Project <span>v1.0</span>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-button"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu size={21} />
            </button>
            <span>Workspace</span>
            <span className="crumb-slash">/</span>
            <strong>{page}</strong>
          </div>
          <div className="topbar-actions">
            <span className="campus-pill">
              <span className="status-dot" /> Campus community
            </span>
            <button
              className="icon-button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            <Link
              className="cart-link icon-button"
              href="/cart"
              aria-label={`Shopping cart, ${cart.reduce((sum, i) => sum + i.quantity, 0)} items`}
            >
              <ShoppingCart size={20} />
              {cart.length > 0 && (
                <span className="cart-count">{cart.reduce((sum, i) => sum + i.quantity, 0)}</span>
              )}
            </Link>
            <span className="topbar-divider" />
            {user ? (
              <div className="account">
                <span className="avatar">
                  {user.name
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')}
                </span>
                <span className="account-name">
                  {user.name.split(' ')[0]}
                  <small>{user.role === 'admin' ? 'Administrator' : 'Student'}</small>
                </span>
                <button
                  className="icon-button"
                  aria-label="Sign out"
                  onClick={async () => {
                    try {
                      await logout();
                      router.push('/');
                    } catch (e) {
                      notify(e instanceof Error ? e.message : 'Sign out failed');
                    }
                  }}
                >
                  <LogOut size={17} />
                </button>
              </div>
            ) : (
              <Link className="button small" href="/login">
                {loading ? 'Loading…' : 'Sign in'}
              </Link>
            )}
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="page-footer">
          <span>Made for the way campus lives.</span>
          <span>
            CampusCart © 2026 <span className="footer-dot">·</span> A CSC337 project
          </span>
        </footer>
      </div>
    </div>
  );
}
