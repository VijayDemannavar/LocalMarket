import { supabase } from '../lib/supabase';
import { ShippingAddressSnapshot } from '../types/orders';

export const isPhonePeEnabled =
  String(import.meta.env.VITE_PHONEPE_ENABLED ?? 'false').toLowerCase() === 'true';

export interface PhonePeOrderPayload {
  purpose: 'order_checkout' | 'vendor_subscription';
  items?: { product_id: string; quantity: number; image_url?: string }[];
  shipping_address?: ShippingAddressSnapshot;
  coupon_code?: string | null;
  idempotency_key?: string;
  subscription_id?: string;
  redirect_url?: string;
}

export interface PhonePeInitResponse {
  merchant_transaction_id: string;
  redirect_url: string;
  checkout_group_id: string | null;
  subscription_id: string | null;
}

export async function createPhonePePayment(
  payload: PhonePeOrderPayload
): Promise<{ data: PhonePeInitResponse | null; error: string | null }> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase.functions.invoke('phonepe-create-payment', {
    body: payload,
  });
  if (error || !data?.redirect_url) {
    return {
      data: null,
      error:
        error?.message ??
        'PhonePe payment initialization failed. Ensure PhonePe Edge Functions and merchant secrets are configured.',
    };
  }
  return { data: data as PhonePeInitResponse, error: null };
}

export async function checkPhonePeStatus(
  merchantTransactionId: string
): Promise<{ code: string; checkout_group_id: string | null; subscription_id: string | null; error: string | null }> {
  if (!supabase) {
    return { code: 'ERROR', checkout_group_id: null, subscription_id: null, error: 'Supabase not configured.' };
  }
  const { data, error } = await supabase.functions.invoke('phonepe-status', {
    body: { merchant_transaction_id: merchantTransactionId },
  });
  if (error) {
    return { code: 'ERROR', checkout_group_id: null, subscription_id: null, error: error.message };
  }
  return {
    code: String(data?.code ?? 'PAYMENT_PENDING'),
    checkout_group_id: data?.checkout_group_id ?? null,
    subscription_id: data?.subscription_id ?? null,
    error: null,
  };
}
