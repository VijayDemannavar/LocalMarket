import { CartItem, VendorShop } from '../types/marketplace';
import { CouponRecord } from '../types/orders';

export interface VendorCartGroup {
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  items: CartItem[];
  subtotalInr: number;
  deliveryFeeInr: number;
}

export const FREE_DELIVERY_THRESHOLD_INR = 499;
export const STANDARD_DELIVERY_FEE_INR = 49;

export function groupCartByVendor(
  items: CartItem[],
  vendors: VendorShop[]
): VendorCartGroup[] {
  const vendorMap = new Map(vendors.map((v) => [v.id, v]));
  const groups = new Map<string, VendorCartGroup>();

  for (const item of items) {
    const vId = item.product.vendorId;
    const vendor = vendorMap.get(vId);
    let group = groups.get(vId);
    if (!group) {
      group = {
        vendorId: vId,
        vendorName: vendor?.name ?? 'Local Vendor',
        vendorSlug: vendor?.slug ?? '',
        items: [],
        subtotalInr: 0,
        deliveryFeeInr: 0,
      };
      groups.set(vId, group);
    }
    group.items.push(item);
    group.subtotalInr += item.product.priceInr * item.quantity;
  }

  for (const group of groups.values()) {
    group.deliveryFeeInr =
      group.subtotalInr >= FREE_DELIVERY_THRESHOLD_INR ? 0 : STANDARD_DELIVERY_FEE_INR;
  }

  return Array.from(groups.values());
}

export function calculateCouponDiscount(
  subtotalInr: number,
  coupon: CouponRecord | null
): { discountInr: number; error: string | null } {
  if (!coupon) return { discountInr: 0, error: null };
  if (subtotalInr < coupon.min_order_inr) {
    return {
      discountInr: 0,
      error: `Minimum order of ₹${coupon.min_order_inr} required for ${coupon.code}.`,
    };
  }

  let discount =
    coupon.discount_type === 'percentage'
      ? Math.round((subtotalInr * coupon.discount_value) / 100)
      : coupon.discount_value;

  if (coupon.max_discount_inr !== null && discount > coupon.max_discount_inr) {
    discount = coupon.max_discount_inr;
  }
  if (discount > subtotalInr) {
    discount = subtotalInr;
  }
  return { discountInr: discount, error: null };
}
