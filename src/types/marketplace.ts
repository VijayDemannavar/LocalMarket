export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  accentBg: string;
  accentColor: string;
}

export interface VendorShop {
  id: string;
  name: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  logoUrl: string;
  bannerUrl: string;
  description: string;
  location: string;
  city: string;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  deliveryModes: ('Self-Delivery' | 'Delivery Partner')[];
  establishedYear: number;
}

export interface Product {
  id: string;
  vendorId: string;
  name: string;
  slug: string;
  priceInr: number;
  compareAtPriceInr?: number;
  imageUrl: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  inStock: boolean;
  stockCount: number;
  rating: number;
  reviewCount: number;
  isTrending?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
