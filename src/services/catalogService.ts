import { supabase } from '../lib/supabase';
import { CATEGORIES } from '../data/categories';
import { PRODUCTS } from '../data/products';
import { VENDORS } from '../data/vendors';
import { makeProductGallery, makeShopBanner, makeShopLogo } from '../data/visuals';
import { Product, VendorShop } from '../types/marketplace';

interface DbShopRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category_slug: string;
  logo_url: string | null;
  banner_url: string | null;
  address: string;
  city: string;
  created_at: string;
}

interface DbProductRow {
  id: string;
  shop_id: string | null;
  vendor_id: string;
  vendor_name: string;
  name: string;
  description: string | null;
  category_slug: string;
  price_inr: number;
  compare_at_price_inr: number | null;
  stock_quantity: number;
  image_url: string | null;
  is_active: boolean;
  approval_status: string;
  submitted_at: string | null;
}

function getCategoryName(slug: string): string {
  return CATEGORIES.find((c) => c.slug === slug)?.name ?? 'Local Goods';
}

export async function fetchPublicCatalog(): Promise<{
  vendors: VendorShop[];
  products: Product[];
  error: string | null;
}> {
  if (!supabase) {
    return { vendors: VENDORS, products: PRODUCTS, error: null };
  }

  const [shopsRes, productsRes] = await Promise.all([
    supabase
      .from('shops')
      .select('id, name, slug, description, category_slug, logo_url, banner_url, address, city, created_at')
      .eq('is_active', true)
      .eq('approval_status', 'approved'),
    supabase
      .from('catalog_products')
      .select(
        'id, shop_id, vendor_id, vendor_name, name, description, category_slug, price_inr, compare_at_price_inr, stock_quantity, image_url, is_active, approval_status, submitted_at'
      )
      .eq('is_active', true)
      .eq('approval_status', 'approved'),
  ]);

  if (shopsRes.error || productsRes.error) {
    return {
      vendors: VENDORS,
      products: PRODUCTS,
      error: shopsRes.error?.message ?? productsRes.error?.message ?? 'Failed to load live catalog.',
    };
  }

  // Merge live approved shops with sample vendors (deduplicated by id)
  const vendorMap = new Map<string, VendorShop>(VENDORS.map((v) => [v.id, v]));
  const approvedLiveShopIds = new Set<string>();

  for (const row of (shopsRes.data ?? []) as DbShopRow[]) {
    approvedLiveShopIds.add(row.id);
    vendorMap.set(row.id, {
      id: row.id,
      name: row.name,
      slug: row.slug,
      categorySlug: row.category_slug,
      categoryName: getCategoryName(row.category_slug),
      logoUrl: row.logo_url || makeShopLogo(row.name, row.category_slug),
      bannerUrl: row.banner_url || makeShopBanner(row.name, row.category_slug),
      description: row.description || `${row.name} — verified local shop on LOCAL MARKET.`,
      location: `${row.address}, ${row.city}`,
      city: row.city,
      rating: 4.8,
      reviewCount: 0,
      isFeatured: false,
      deliveryModes: ['Self-Delivery', 'Delivery Partner'],
      establishedYear: new Date(row.created_at).getFullYear(),
    });
  }

  // Merge live approved products with sample products (preferring live DB stock/price)
  const productMap = new Map<string, Product>(PRODUCTS.map((p) => [p.id, p]));

  for (const row of (productsRes.data ?? []) as DbProductRow[]) {
    const existing = productMap.get(row.id);
    // For newly submitted vendor products (vp-*), require that their shop is approved & active
    if (!existing && row.shop_id && !approvedLiveShopIds.has(row.shop_id)) {
      continue;
    }

    const catName = getCategoryName(row.category_slug);
    const fallbackGallery = makeProductGallery(row.name, row.category_slug, row.vendor_name, 0);
    const primaryImg = row.image_url || existing?.imageUrl || fallbackGallery[0];

    productMap.set(row.id, {
      id: row.id,
      vendorId: row.shop_id || row.vendor_id,
      name: row.name,
      brand: existing?.brand ?? row.vendor_name,
      slug: existing?.slug ?? row.id,
      priceInr: Number(row.price_inr),
      compareAtPriceInr: row.compare_at_price_inr ? Number(row.compare_at_price_inr) : existing?.compareAtPriceInr,
      imageUrl: primaryImg,
      images: existing?.images ?? (row.image_url ? [row.image_url] : fallbackGallery),
      description: row.description || existing?.description || `${row.name} from ${row.vendor_name}.`,
      categorySlug: row.category_slug,
      categoryName: catName,
      inStock: row.stock_quantity > 0,
      stockCount: row.stock_quantity,
      rating: existing?.rating ?? 4.8,
      reviewCount: existing?.reviewCount ?? 0,
      popularityScore: existing?.popularityScore ?? 50,
      createdAt: row.submitted_at ? row.submitted_at.slice(0, 10) : existing?.createdAt ?? '2026-12-01',
      isTrending: existing?.isTrending ?? false,
    });
  }

  return {
    vendors: Array.from(vendorMap.values()),
    products: Array.from(productMap.values()),
    error: null,
  };
}
