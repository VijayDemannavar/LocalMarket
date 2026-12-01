import { SampleReview } from '../types/marketplace';

const SAMPLE_PRODUCT_REVIEWS: SampleReview[] = [
  {
    id: 'rev-1',
    authorName: 'Ananya S.',
    rating: 5,
    date: '18 Nov 2026',
    title: 'Genuine quality and fast local dispatch',
    comment: 'Arrived neatly packed the very next day. Quality matches the description and feels worth every rupee.',
    verifiedPurchase: true,
  },
  {
    id: 'rev-2',
    authorName: 'Rohan Kulkarni',
    rating: 5,
    date: '11 Nov 2026',
    title: 'Much better than generic marketplace listings',
    comment: 'Love buying directly from a verified neighborhood store. Fresh stock and responsive packaging.',
    verifiedPurchase: true,
  },
  {
    id: 'rev-3',
    authorName: 'Meera Nair',
    rating: 4,
    date: '02 Nov 2026',
    title: 'Good value for the price',
    comment: 'Solid product and accurate sizing/details. Would happily order again from this shop.',
    verifiedPurchase: true,
  },
];

const SAMPLE_SHOP_REVIEWS: SampleReview[] = [
  {
    id: 'srev-1',
    authorName: 'Vikramjit Singh',
    rating: 5,
    date: '22 Nov 2026',
    title: 'Trusted neighborhood merchant',
    comment: 'Always consistent quality, transparent pricing, and quick self-delivery within the city.',
    verifiedPurchase: true,
  },
  {
    id: 'srev-2',
    authorName: 'Priya Menon',
    rating: 5,
    date: '14 Nov 2026',
    title: 'Great packaging & authentic products',
    comment: 'Ordered multiple items from this storefront and everything arrived in perfect condition.',
    verifiedPurchase: true,
  },
  {
    id: 'srev-3',
    authorName: 'Siddharth Joshi',
    rating: 4,
    date: '05 Nov 2026',
    title: 'Reliable local store',
    comment: 'Smooth experience from browsing to delivery tracking.',
    verifiedPurchase: true,
  },
];

export function getProductReviews(productId: string): SampleReview[] {
  const seed = productId.charCodeAt(productId.length - 1) % SAMPLE_PRODUCT_REVIEWS.length;
  return [
    ...SAMPLE_PRODUCT_REVIEWS.slice(seed),
    ...SAMPLE_PRODUCT_REVIEWS.slice(0, seed),
  ];
}

export function getShopReviews(vendorId: string): SampleReview[] {
  const seed = vendorId.charCodeAt(vendorId.length - 1) % SAMPLE_SHOP_REVIEWS.length;
  return [
    ...SAMPLE_SHOP_REVIEWS.slice(seed),
    ...SAMPLE_SHOP_REVIEWS.slice(0, seed),
  ];
}
