import { Product, VendorShop } from '../types/marketplace';

export type ProductSortOption =
  | 'popularity'
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'rating';

export type StockFilterOption = 'all' | 'in_stock' | 'out_of_stock';

export interface ProductFilterCriteria {
  query?: string;
  categorySlug?: string;
  vendorId?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  minRating?: number;
  stockStatus?: StockFilterOption;
  sortBy?: ProductSortOption;
}

export function filterAndSortProducts(
  products: Product[],
  vendors: VendorShop[],
  criteria: ProductFilterCriteria
): Product[] {
  const vendorById = new Map(vendors.map((v) => [v.id, v]));
  const q = (criteria.query ?? '').trim().toLowerCase();

  const filtered = products.filter((p) => {
    const vendor = vendorById.get(p.vendorId);

    if (q) {
      const matchesQuery =
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (vendor ? vendor.name.toLowerCase().includes(q) : false);
      if (!matchesQuery) return false;
    }

    if (criteria.categorySlug && criteria.categorySlug !== 'all') {
      if (p.categorySlug !== criteria.categorySlug) return false;
    }

    if (criteria.vendorId && criteria.vendorId !== 'all') {
      if (p.vendorId !== criteria.vendorId) return false;
    }

    if (typeof criteria.minPrice === 'number' && !Number.isNaN(criteria.minPrice)) {
      if (p.priceInr < criteria.minPrice) return false;
    }

    if (typeof criteria.maxPrice === 'number' && !Number.isNaN(criteria.maxPrice)) {
      if (p.priceInr > criteria.maxPrice) return false;
    }

    if (typeof criteria.minRating === 'number' && criteria.minRating > 0) {
      if (p.rating < criteria.minRating) return false;
    }

    if (criteria.stockStatus === 'in_stock' && !p.inStock) return false;
    if (criteria.stockStatus === 'out_of_stock' && p.inStock) return false;

    return true;
  });

  const sortBy = criteria.sortBy ?? 'popularity';
  return [...filtered].sort((a, b) => {
    if (sortBy === 'price_asc') return a.priceInr - b.priceInr;
    if (sortBy === 'price_desc') return b.priceInr - a.priceInr;
    if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
    if (sortBy === 'rating') return b.rating - a.rating;
    return b.popularityScore - a.popularityScore;
  });
}
