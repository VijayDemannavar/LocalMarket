import { useEffect, useState } from 'react';
import { PRODUCTS } from '../data/products';
import { VENDORS } from '../data/vendors';
import { fetchPublicCatalog } from '../services/catalogService';
import { Product, VendorShop } from '../types/marketplace';

export function useCatalog(): {
  vendors: VendorShop[];
  products: Product[];
  loading: boolean;
  error: string | null;
} {
  const [vendors, setVendors] = useState<VendorShop[]>(VENDORS);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicCatalog().then((res) => {
      if (!active) return;
      setVendors(res.vendors);
      setProducts(res.products);
      setError(res.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return { vendors, products, loading, error };
}
