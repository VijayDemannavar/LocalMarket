import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from 'react';
import { CartItem, Product } from '../types/marketplace';
import { PRODUCTS } from '../data/products';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

const CART_STORAGE_KEY = 'local_market_cart_v1';
const WISHLIST_STORAGE_KEY = 'local_market_wishlist_v1';
const WISHLIST_OWNER_KEY = 'local_market_wishlist_owner_v1';

interface StoredCartEntry {
  productId: string;
  quantity: number;
}

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredCartEntry[];
    if (!Array.isArray(parsed)) return [];
    const hydrated: CartItem[] = [];
    for (const entry of parsed) {
      const product = PRODUCTS.find((p) => p.id === entry.productId);
      if (product && product.inStock && product.stockCount > 0 && entry.quantity > 0) {
        hydrated.push({
          product,
          quantity: Math.min(entry.quantity, product.stockCount),
        });
      }
    }
    return hydrated;
  } catch {
    return [];
  }
}

function loadInitialWishlist(): string[] {
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((id) => PRODUCTS.some((p) => p.id === id)))
    );
  } catch {
    return [];
  }
}

function getWishlistOwner(): string {
  try {
    return window.localStorage.getItem(WISHLIST_OWNER_KEY) ?? 'guest';
  } catch {
    return 'guest';
  }
}

function setWishlistOwner(owner: string): void {
  try {
    window.localStorage.setItem(WISHLIST_OWNER_KEY, owner);
  } catch {
    // Ignore storage quota errors
  }
}

interface CartContextValue {
  items: CartItem[];
  wishlistIds: string[];
  wishlistSyncing: boolean;
  wishlistError: string | null;
  totalItems: number;
  subtotalInr: number;
  isCartOpen: boolean;
  toastMessage: string | null;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  toggleWishlist: (productId: string, productName?: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  showToast: (message: string) => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [wishlistIds, setWishlistIds] = useState<string[]>(loadInitialWishlist);
  const [wishlistSyncing, setWishlistSyncing] = useState(false);
  const [wishlistError, setWishlistError] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const pendingWishlistRef = useRef<Set<string>>(new Set());
  const prevUserIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    try {
      const serialized: StoredCartEntry[] = items.map((i) => ({
        productId: i.product.id,
        quantity: i.quantity,
      }));
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(serialized));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  // Sync wishlist with Supabase when customer signs in, and clear on sign-out
  useEffect(() => {
    if (authLoading) return;

    const currentUserId = user?.id;
    const prevUserId = prevUserIdRef.current;
    prevUserIdRef.current = currentUserId;

    // Signed out: reset to empty guest wishlist so previous user's items don't persist
    if (!currentUserId) {
      if (prevUserId) {
        setWishlistIds([]);
        setWishlistOwner('guest');
        setWishlistError(null);
      }
      return;
    }

    if (!supabase) return;
    let active = true;

    const syncWishlist = async () => {
      const client = supabase;
      if (!client) return;

      setWishlistSyncing(true);
      setWishlistError(null);

      const { data, error } = await client
        .from('wishlist_items')
        .select('product_id')
        .eq('user_id', currentUserId);

      if (!active) return;

      if (error) {
        setWishlistError(`Failed to sync wishlist: ${error.message}`);
        setWishlistSyncing(false);
        return;
      }

      const remoteIds = Array.from(
        new Set(
          (data ?? [])
            .map((row) => String(row.product_id))
            .filter((id) => PRODUCTS.some((p) => p.id === id))
        )
      );

      // Only merge guest items if localStorage was owned by a guest (not a stale logged-in cache)
      const owner = getWishlistOwner();
      let mergedIds = remoteIds;

      if (owner === 'guest') {
        const guestIds = loadInitialWishlist();
        const missingInRemote = guestIds.filter((id) => !remoteIds.includes(id));

        if (missingInRemote.length > 0) {
          const { error: upsertErr } = await client
            .from('wishlist_items')
            .upsert(
              missingInRemote.map((product_id) => ({
                user_id: currentUserId,
                product_id,
              })),
              { onConflict: 'user_id,product_id', ignoreDuplicates: true }
            );

          if (!active) return;

          if (upsertErr) {
            setWishlistError(`Could not merge guest wishlist: ${upsertErr.message}`);
          } else {
            mergedIds = Array.from(new Set([...remoteIds, ...missingInRemote]));
          }
        }
      }

      setWishlistOwner(currentUserId);
      setWishlistIds(mergedIds);
      setWishlistSyncing(false);
    };

    void syncWishlist();
    return () => {
      active = false;
    };
  }, [user?.id, authLoading]);

  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (!product.inStock || product.stockCount <= 0) {
        showToast(`${product.name} is currently out of stock.`);
        return;
      }
      const safeQty = Math.max(1, Math.min(quantity, product.stockCount));
      let hitStockCap = false;

      setItems((prev) => {
        const existing = prev.find((i) => i.product.id === product.id);
        if (existing) {
          const nextQty = existing.quantity + safeQty;
          if (nextQty > product.stockCount) {
            hitStockCap = true;
          }
          return prev.map((i) =>
            i.product.id === product.id
              ? { ...i, quantity: Math.min(nextQty, product.stockCount) }
              : i
          );
        }
        return [...prev, { product, quantity: safeQty }];
      });

      if (hitStockCap) {
        showToast(`Maximum available stock (${product.stockCount}) reached for "${product.name}".`);
      } else {
        showToast(`Added "${product.name}" to cart.`);
      }
    },
    [showToast]
  );

  const removeFromCart = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        setItems((prev) => prev.filter((i) => i.product.id !== productId));
        return;
      }
      setItems((prev) =>
        prev.map((i) => {
          if (i.product.id !== productId) return i;
          if (quantity > i.product.stockCount) {
            showToast(`Only ${i.product.stockCount} unit(s) available in stock.`);
          }
          return { ...i, quantity: Math.min(quantity, i.product.stockCount) };
        })
      );
    },
    [showToast]
  );

  const toggleWishlist = useCallback(
    async (productId: string, productName?: string) => {
      if (pendingWishlistRef.current.has(productId)) {
        return;
      }

      const exists = wishlistIds.includes(productId);
      setWishlistError(null);

      // Logged-in customer: persist to Supabase first and verify no error before updating local state
      if (supabase && user?.id) {
        pendingWishlistRef.current.add(productId);
        try {
          if (exists) {
            const { error } = await supabase
              .from('wishlist_items')
              .delete()
              .eq('user_id', user.id)
              .eq('product_id', productId);

            if (error) {
              const msg = `Could not remove ${productName ?? 'item'} from wishlist: ${error.message}`;
              setWishlistError(msg);
              showToast(msg);
              return;
            }

            setWishlistIds((prev) => prev.filter((id) => id !== productId));
            showToast(`Removed ${productName ?? 'item'} from wishlist.`);
          } else {
            const { error } = await supabase
              .from('wishlist_items')
              .upsert(
                { user_id: user.id, product_id: productId },
                { onConflict: 'user_id,product_id', ignoreDuplicates: true }
              );

            if (error) {
              const msg = `Could not save ${productName ?? 'item'} to wishlist: ${error.message}`;
              setWishlistError(msg);
              showToast(msg);
              return;
            }

            setWishlistIds((prev) => (prev.includes(productId) ? prev : [...prev, productId]));
            showToast(`Saved ${productName ?? 'item'} to wishlist.`);
          }
        } finally {
          pendingWishlistRef.current.delete(productId);
        }
        return;
      }

      // Guest wishlist (localStorage only)
      setWishlistOwner('guest');
      setWishlistIds((prev) =>
        exists
          ? prev.filter((id) => id !== productId)
          : prev.includes(productId)
            ? prev
            : [...prev, productId]
      );
      showToast(
        exists
          ? `Removed ${productName ?? 'item'} from wishlist.`
          : `Saved ${productName ?? 'item'} to wishlist.`
      );
    },
    [wishlistIds, showToast, user?.id]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalInr = useMemo(
    () => items.reduce((sum, item) => sum + item.product.priceInr * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        wishlistIds,
        wishlistSyncing,
        wishlistError,
        totalItems,
        subtotalInr,
        isCartOpen,
        toastMessage,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        addToCart,
        removeFromCart,
        updateQuantity,
        toggleWishlist,
        isWishlisted,
        showToast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
