import { supabase } from '../lib/supabase';
import { ShippingAddressSnapshot } from '../types/orders';

export const isPaytmEnabled =
  String(import.meta.env.VITE_PAYTM_ENABLED ?? 'false').toLowerCase() === 'true';

export interface PaytmOrderPayload {
  purpose: 'order_checkout' | 'vendor_subscription';
  items?: { product_id: string; quantity: number; image_url?: string }[];
  shipping_address?: ShippingAddressSnapshot;
  coupon_code?: string | null;
  idempotency_key?: string;
  subscription_id?: string;
}

export interface PaytmInitResponse {
  mid: string;
  order_id: string;
  txn_token: string;
  amount: string;
  paytm_host: string;
  checkout_group_id: string | null;
  subscription_id: string | null;
}

export async function initiatePaytmTransaction(
  payload: PaytmOrderPayload
): Promise<{ data: PaytmInitResponse | null; error: string | null }> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase.functions.invoke('paytm-initiate-transaction', {
    body: payload,
  });
  if (error || !data?.txn_token) {
    return {
      data: null,
      error:
        error?.message ??
        'Paytm transaction initialization failed. Ensure Paytm Edge Functions and merchant secrets are configured.',
    };
  }
  return { data: data as PaytmInitResponse, error: null };
}

export async function checkPaytmStatus(
  orderId: string
): Promise<{ result_status: string; checkout_group_id: string | null; subscription_id: string | null; error: string | null }> {
  if (!supabase) {
    return { result_status: 'ERROR', checkout_group_id: null, subscription_id: null, error: 'Supabase not configured.' };
  }
  const { data, error } = await supabase.functions.invoke('paytm-status', {
    body: { order_id: orderId },
  });
  if (error) {
    return { result_status: 'ERROR', checkout_group_id: null, subscription_id: null, error: error.message };
  }
  return {
    result_status: String(data?.result_status ?? 'PENDING'),
    checkout_group_id: data?.checkout_group_id ?? null,
    subscription_id: data?.subscription_id ?? null,
    error: null,
  };
}
