import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID') ?? '';
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';

    if (!supabaseUrl || !serviceRoleKey || !razorpayKeyId || !razorpayKeySecret) {
      return jsonResponse({ error: 'Server payment configuration is incomplete.' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const body = await req.json();
    const { items, shipping_address, coupon_code, idempotency_key } = body;

    if (!idempotency_key || !Array.isArray(items) || items.length === 0 || !shipping_address) {
      return jsonResponse({ error: 'Missing required checkout payload.' }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // 1. Atomic server-side price, coupon, stock validation & multi-vendor order creation
    const { data: rpcData, error: rpcErr } = await adminClient.rpc('create_checkout_orders', {
      p_customer_id: userData.user.id,
      p_items: items,
      p_shipping_address: shipping_address,
      p_coupon_code: coupon_code ?? null,
      p_payment_method: 'razorpay',
      p_idempotency_key: idempotency_key,
    });

    if (rpcErr || !rpcData) {
      return jsonResponse({ error: rpcErr?.message ?? 'Failed to create checkout orders.' }, 400);
    }

    const totalInr = Number(rpcData.total_inr);
    const amountPaise = Math.round(totalInr * 100);

    // Reuse existing Razorpay order if idempotent retry
    const { data: existingPayment } = await adminClient
      .from('payments')
      .select('razorpay_order_id, amount_inr')
      .eq('checkout_group_id', idempotency_key)
      .eq('user_id', userData.user.id)
      .maybeSingle();

    if (existingPayment?.razorpay_order_id) {
      return jsonResponse({
        razorpay_order_id: existingPayment.razorpay_order_id,
        amount_paise: Math.round(Number(existingPayment.amount_inr) * 100),
        currency: 'INR',
        key_id: razorpayKeyId,
        checkout_group_id: idempotency_key,
      });
    }

    // 2. Create Razorpay Order using server-side secret
    const authBasic = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authBasic}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: String(idempotency_key).slice(0, 40),
        notes: {
          checkout_group_id: idempotency_key,
          customer_id: userData.user.id,
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      return jsonResponse({ error: `Razorpay order creation failed: ${errText}` }, 502);
    }

    const rzpOrder = await rzpRes.json();

    // 3. Record pending payment intent
    const { error: payErr } = await adminClient.from('payments').insert({
      user_id: userData.user.id,
      purpose: 'order_checkout',
      checkout_group_id: idempotency_key,
      gateway: 'razorpay',
      razorpay_order_id: rzpOrder.id,
      amount_inr: totalInr,
      status: 'created',
    });

    if (payErr) {
      return jsonResponse({ error: payErr.message }, 500);
    }

    return jsonResponse({
      razorpay_order_id: rzpOrder.id,
      amount_paise: amountPaise,
      currency: 'INR',
      key_id: razorpayKeyId,
      checkout_group_id: idempotency_key,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
