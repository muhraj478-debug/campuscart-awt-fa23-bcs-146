'use client';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import type { User, CartItem, Product } from '@campuscart/shared';
import { api, json, ApiError } from '@/lib/api';
interface Context {
  user: User | null;
  loading: boolean;
  cart: CartItem[];
  theme: string;
  toggleTheme: () => void;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addToCart: (p: Product) => Promise<boolean>;
  logout: () => Promise<void>;
  notify: (message: string) => void;
}
const AppContext = createContext<Context | null>(null);
export function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [cart, setCart] = useState<CartItem[]>([]),
    [theme, setTheme] = useState('light'),
    [toast, setToast] = useState('');
  const notify = useCallback((message: string) => setToast(message), []);
  const refreshUser = useCallback(async () => {
    try {
      setUser((await api<User>('/auth/me')).data);
    } catch (error) {
      setUser(null);
      if (!(error instanceof ApiError && error.status === 401))
        notify('Cannot connect to the API. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }, [notify]);
  const refreshCart = useCallback(async () => {
    try {
      setCart((await api<CartItem[]>('/cart')).data);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setCart([]);
      else notify(error instanceof Error ? error.message : 'Cart could not be loaded');
    }
  }, [notify]);
  useEffect(() => {
    void refreshUser();
    const saved = localStorage.getItem('campuscart-theme');
    if (saved === 'dark') setTheme('dark');
  }, [refreshUser]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('campuscart-theme', theme);
  }, [theme]);
  useEffect(() => {
    if (user) void refreshCart();
    else setCart([]);
  }, [user, refreshCart]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'light' ? 'dark' : 'light')), []);
  const addToCart = useCallback(
    async (product: Product) => {
      if (!user) return false;
      try {
        const current = cart.find((i) => i.product._id === product._id)?.quantity || 0;
        setCart(
          (
            await api<CartItem[]>('/cart', {
              method: 'PUT',
              body: json({ productId: product._id, quantity: current + 1 }),
            })
          ).data,
        );
        notify(`${product.name} added to your cart`);
        return true;
      } catch (error) {
        notify(error instanceof Error ? error.message : 'Could not add item');
        return false;
      }
    },
    [user, cart, notify],
  );
  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
    setCart([]);
    notify('You have been signed out');
  }, [notify]);
  const value = useMemo(
    () => ({
      user,
      loading,
      cart,
      theme,
      toggleTheme,
      refreshUser,
      refreshCart,
      addToCart,
      logout,
      notify,
    }),
    [user, loading, cart, theme, toggleTheme, refreshUser, refreshCart, addToCart, logout, notify],
  );
  return (
    <AppContext.Provider value={value}>
      {children}
      {toast && (
        <div className="toast" role="status">
          <span className="toast-dot" />
          {toast}
          <button aria-label="Dismiss notification" onClick={() => setToast('')}>
            ×
          </button>
        </div>
      )}
    </AppContext.Provider>
  );
}
export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('App context is missing');
  return context;
}
