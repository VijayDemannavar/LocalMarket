import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { CartItem, Product } from '../types/marketplace';
import { PRODUCTS } from '../data/products';

const CART_STORAGE_KEY = 'local_market_cart_v1';
const WISHLIST_STORAGE_KEY = 'local_market_wishlist_v1';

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
    return parsed.filter((id) => PRODUCTS.some((p) => p.id === id));
  } catch {
    return [];
  }
}

interface CartContextValue {
  items: CartItem[];
  wishlistIds: string[];
  totalItems: number;
  subtotalInr: number;
  isCartOpen: boolean;
  toastMessage: string | null;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  toggleWishlist: (productId: string, productName?: string) => void;
  isWishlisted: (productId: string) => boolean;
  showToast: (message: string) => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [wishlistIds, setWishlistIds] = useState<string[]>(loadInitialWishlist);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
    (productId: string, productName?: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        showToast(
          exists
            ? `Removed ${productName ?? 'item'} from wishlist.`
            : `Saved ${productName ?? 'item'} to wishlist.`
        );
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast]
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
