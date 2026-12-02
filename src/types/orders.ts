export type PaymentMethod = 'phonepe' | 'paytm' | 'cod' | 'razorpay';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type RefundRequestStatus =
  | 'none'
  | 'requested'
  | 'approved'
  | 'processed'
  | 'rejected';

export interface ShippingAddressSnapshot {
  full_name: string;
  phone: string;
  house_building: string;
  street_area: string;
  city: string;
  state: string;
  pin_code: string;
  landmark?: string | null;
  address_type?: string;
}

export interface OrderItemRecord {
  id: string;
  order_id: string;
  product_id: string;
  vendor_id: string;
  product_name: string;
  product_image: string | null;
  unit_price_inr: number;
  quantity: number;
  line_total_inr: number;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  checkout_group_id: string;
  customer_id: string;
  vendor_id: string;
  vendor_name: string;
  shipping_address: ShippingAddressSnapshot;
  subtotal_inr: number;
  discount_inr: number;
  delivery_fee_inr: number;
  total_inr: number;
  coupon_code: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  cancellation_reason: string | null;
  refund_request_status: RefundRequestStatus;
  refund_request_reason: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItemRecord[];
}

export interface CouponRecord {
  id: string;
  shop_id: string | null;
  code: string;
  discount_type: 'percentage' | 'flat';
  discount_value: number;
  min_order_inr: number;
  max_discount_inr: number | null;
  is_active: boolean;
}
