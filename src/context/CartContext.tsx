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
const CART_OWNER_KEY = 'local_market_cart_owner_v1';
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

function getStorageOwner(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? 'guest';
  } catch {
    return 'guest';
  }
}

function setStorageOwner(key: string, owner: string): void {
  try {
    window.localStorage.setItem(key, owner);
  } catch {
    // Ignore storage quota errors
  }
}

interface CartContextValue {
  items: CartItem[];
  wishlistIds: string[];
  wishlistSyncing: boolean;
  wishlistError: string | null;
  cartSyncing: boolean;
  cartSyncError: string | null;
  totalItems: number;
  subtotalInr: number;
  isCartOpen: boolean;
  toastMessage: string | null;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string, productName?: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  showToast: (message: string) => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [cartSyncing, setCartSyncing] = useState(false);
  const [cartSyncError, setCartSyncError] = useState<string | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>(loadInitialWishlist);
  const [wishlistSyncing, setWishlistSyncing] = useState(false);
  const [wishlistError, setWishlistError] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const itemsRef = useRef<CartItem[]>(items);
  const pendingCartRef = useRef<Set<string>>(new Set());
  const hasLocalCartMutationRef = useRef<boolean>(false);
  const pendingWishlistRef = useRef<Set<string>>(new Set());
  const prevUserIdRef = useRef<string | undefined>(undefined);
  const prevCartUserIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    itemsRef.current = items;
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

  // Sync cart with Supabase when customer signs in, and clear on sign-out
  useEffect(() => {
    if (authLoading) return;

    const currentUserId = user?.id;
    const prevUserId = prevCartUserIdRef.current;
    prevCartUserIdRef.current = currentUserId;

    if (!currentUserId) {
      if (prevUserId) {
        itemsRef.current = [];
        setItems([]);
        setStorageOwner(CART_OWNER_KEY, 'guest');
        setCartSyncError(null);
        hasLocalCartMutationRef.current = false;
      }
      return;
    }

    if (!supabase) return;
    let active = true;

    const syncCart = async () => {
      const client = supabase;
      if (!client) return;
      setCartSyncing(true);
      setCartSyncError(null);

      const { data, error } = await client
        .from('cart_items')
        .select('product_id, quantity')
        .eq('user_id', currentUserId);

      if (!active) return;

      if (error) {
        const msg = `Could not sync cart: ${error.message}`;
        setCartSyncError(msg);
        showToast(msg);
        setCartSyncing(false);
        return;
      }

      const mergedMap = new Map<string, number>();
      for (const row of data ?? []) {
        const pid = String(row.product_id);
        const prod = PRODUCTS.find((p) => p.id === pid);
        if (prod && prod.inStock && prod.stockCount > 0) {
          const prevQty = mergedMap.get(pid) ?? 0;
          mergedMap.set(pid, Math.min(prevQty + Number(row.quantity), prod.stockCount));
        }
      }

      const owner = getStorageOwner(CART_OWNER_KEY);
      const shouldMergeLocal = owner === 'guest' || hasLocalCartMutationRef.current;

      if (shouldMergeLocal) {
        const localItems = owner === 'guest' ? loadInitialCart() : itemsRef.current;
        const toUpsert: { user_id: string; product_id: string; quantity: number }[] = [];

        for (const li of localItems) {
          const existingQty = mergedMap.get(li.product.id) ?? 0;
          const nextQty =
            owner === 'guest'
              ? Math.min(existingQty + li.quantity, li.product.stockCount)
              : Math.min(Math.max(existingQty, li.quantity), li.product.stockCount);
          if (nextQty > 0) {
            mergedMap.set(li.product.id, nextQty);
            toUpsert.push({
              user_id: currentUserId,
              product_id: li.product.id,
              quantity: nextQty,
            });
          }
        }

        if (toUpsert.length > 0) {
          const { error: upsertErr } = await client
            .from('cart_items')
            .upsert(toUpsert, { onConflict: 'user_id,product_id' });

          if (!active) return;
          if (upsertErr) {
            const msg = `Could not save merged cart items: ${upsertErr.message}`;
            setCartSyncError(msg);
            showToast(msg);
          }
        }
      }

      if (!active) return;

      const hydrated: CartItem[] = [];
      for (const [pid, qty] of mergedMap.entries()) {
        const product = PRODUCTS.find((p) => p.id === pid);
        if (product) hydrated.push({ product, quantity: qty });
      }

      setStorageOwner(CART_OWNER_KEY, currentUserId);
      itemsRef.current = hydrated;
      setItems(hydrated);
      setCartSyncing(false);
    };

    void syncCart();
    return () => {
      active = false;
    };
  }, [user?.id, authLoading, showToast]);

  // Sync wishlist with Supabase when customer signs in, and clear on sign-out
  useEffect(() => {
    if (authLoading) return;

    const currentUserId = user?.id;
    const prevUserId = prevUserIdRef.current;
    prevUserIdRef.current = currentUserId;

    if (!currentUserId) {
      if (prevUserId) {
        setWishlistIds([]);
        setStorageOwner(WISHLIST_OWNER_KEY, 'guest');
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

      const owner = getStorageOwner(WISHLIST_OWNER_KEY);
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

      setStorageOwner(WISHLIST_OWNER_KEY, currentUserId);
      setWishlistIds(mergedIds);
      setWishlistSyncing(false);
    };

    void syncWishlist();
    return () => {
      active = false;
    };
  }, [user?.id, authLoading]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1) => {
      if (!product.inStock || product.stockCount <= 0) {
        showToast(`${product.name} is currently out of stock.`);
        return;
      }
      if (pendingCartRef.current.has(product.id)) {
        return;
      }

      pendingCartRef.current.add(product.id);
      hasLocalCartMutationRef.current = true;
      setCartSyncError(null);

      try {
        const currentItems = itemsRef.current;
        const existing = currentItems.find((i) => i.product.id === product.id);
        const rawNext = (existing?.quantity ?? 0) + Math.max(1, quantity);
        const hitStockCap = rawNext > product.stockCount;
        const nextQty = Math.min(rawNext, product.stockCount);

        const nextItems = existing
          ? currentItems.map((i) =>
              i.product.id === product.id ? { ...i, quantity: nextQty } : i
            )
          : [...currentItems, { product, quantity: nextQty }];

        itemsRef.current = nextItems;
        setItems(nextItems);

        if (supabase && user?.id) {
          setStorageOwner(CART_OWNER_KEY, user.id);
          const { error } = await supabase
            .from('cart_items')
            .upsert(
              { user_id: user.id, product_id: product.id, quantity: nextQty },
              { onConflict: 'user_id,product_id' }
            );
          if (error) {
            const msg = `Cart saved locally, but cloud sync failed: ${error.message}`;
            setCartSyncError(msg);
            showToast(msg);
            return;
          }
        } else {
          setStorageOwner(CART_OWNER_KEY, 'guest');
        }

        if (hitStockCap) {
          showToast(`Maximum available stock (${product.stockCount}) reached for "${product.name}".`);
        } else {
          showToast(`Added "${product.name}" to cart.`);
        }
      } finally {
        pendingCartRef.current.delete(product.id);
      }
    },
    [showToast, user?.id]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      if (pendingCartRef.current.has(productId)) {
        return;
      }
      pendingCartRef.current.add(productId);
      hasLocalCartMutationRef.current = true;
      setCartSyncError(null);

      try {
        const nextItems = itemsRef.current.filter((i) => i.product.id !== productId);
        itemsRef.current = nextItems;
        setItems(nextItems);

        if (supabase && user?.id) {
          const { error } = await supabase
            .from('cart_items')
            .delete()
            .eq('user_id', user.id)
            .eq('product_id', productId);
          if (error) {
            const msg = `Could not remove item from cloud cart: ${error.message}`;
            setCartSyncError(msg);
            showToast(msg);
          }
        }
      } finally {
        pendingCartRef.current.delete(productId);
      }
    },
    [showToast, user?.id]
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      if (quantity <= 0) {
        await removeFromCart(productId);
        return;
      }
      if (pendingCartRef.current.has(productId)) {
        return;
      }

      const target = itemsRef.current.find((i) => i.product.id === productId);
      if (!target) return;

      pendingCartRef.current.add(productId);
      hasLocalCartMutationRef.current = true;
      setCartSyncError(null);

      try {
        const capped = Math.min(quantity, target.product.stockCount);
        if (quantity > target.product.stockCount) {
          showToast(`Only ${target.product.stockCount} unit(s) available in stock.`);
        }

        const nextItems = itemsRef.current.map((i) =>
          i.product.id === productId ? { ...i, quantity: capped } : i
        );
        itemsRef.current = nextItems;
        setItems(nextItems);

        if (supabase && user?.id) {
          const { error } = await supabase
            .from('cart_items')
            .upsert(
              { user_id: user.id, product_id: productId, quantity: capped },
              { onConflict: 'user_id,product_id' }
            );
          if (error) {
            const msg = `Quantity updated locally, but cloud sync failed: ${error.message}`;
            setCartSyncError(msg);
            showToast(msg);
          }
        }
      } finally {
        pendingCartRef.current.delete(productId);
      }
    },
    [removeFromCart, showToast, user?.id]
  );

  const clearCart = useCallback(async () => {
    hasLocalCartMutationRef.current = true;
    itemsRef.current = [];
    setItems([]);
    if (supabase && user?.id) {
      await supabase.from('cart_items').delete().eq('user_id', user.id);
    }
  }, [user?.id]);

  const toggleWishlist = useCallback(
    async (productId: string, productName?: string) => {
      if (pendingWishlistRef.current.has(productId)) {
        return;
      }

      const exists = wishlistIds.includes(productId);
      setWishlistError(null);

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

      setStorageOwner(WISHLIST_OWNER_KEY, 'guest');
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
        cartSyncing,
        cartSyncError,
        totalItems,
        subtotalInr,
        isCartOpen,
        toastMessage,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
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
