import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID') ?? '';
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';

    if (!supabaseUrl || !anonKey || !serviceRoleKey || !razorpayKeyId || !razorpayKeySecret) {
      return jsonResponse({ error: 'Server subscription payment configuration incomplete.' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Ensure vendor is approved
    const { data: shopRow } = await adminClient
      .from('shops')
      .select('id, approval_status')
      .eq('vendor_id', userData.user.id)
      .maybeSingle();

    if (!shopRow || shopRow.approval_status !== 'approved') {
      return jsonResponse({ error: 'Only approved vendors can subscribe to the optional plan.' }, 403);
    }

    const { subscription_id } = await req.json();
    if (!subscription_id) {
      return jsonResponse({ error: 'Missing subscription_id.' }, 400);
    }

    const { data: subRow } = await adminClient
      .from('vendor_subscriptions')
      .select('id, vendor_id, status')
      .eq('id', subscription_id)
      .eq('vendor_id', userData.user.id)
      .maybeSingle();

    if (!subRow || !['not_requested', 'pending_payment'].includes(subRow.status)) {
      return jsonResponse({ error: 'Subscription is not eligible for payment.' }, 400);
    }

    // Reuse existing pending Razorpay order if already created for this subscription
    const { data: existingPayment } = await adminClient
      .from('payments')
      .select('razorpay_order_id, amount_inr')
      .eq('subscription_id', subscription_id)
      .eq('user_id', userData.user.id)
      .eq('purpose', 'vendor_subscription')
      .eq('status', 'created')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingPayment?.razorpay_order_id) {
      return jsonResponse({
        razorpay_order_id: existingPayment.razorpay_order_id,
        amount_paise: Math.round(Number(existingPayment.amount_inr) * 100),
        currency: 'INR',
        key_id: razorpayKeyId,
        subscription_id,
      });
    }

    // Server-hardcoded INR 999 (99900 paise)
    const amountPaise = 99900;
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
        receipt: `sub-${String(subscription_id).slice(0, 32)}`,
        notes: {
          purpose: 'vendor_subscription',
          subscription_id,
          vendor_id: userData.user.id,
        },
      }),
    });

    if (!rzpRes.ok) {
      return jsonResponse({ error: 'Failed to create Razorpay subscription order.' }, 502);
    }

    const rzpOrder = await rzpRes.json();

    await adminClient.from('payments').insert({
      user_id: userData.user.id,
      purpose: 'vendor_subscription',
      subscription_id,
      gateway: 'razorpay',
      razorpay_order_id: rzpOrder.id,
      amount_inr: 999.0,
      status: 'created',
    });

    return jsonResponse({
      razorpay_order_id: rzpOrder.id,
      amount_paise: amountPaise,
      currency: 'INR',
      key_id: razorpayKeyId,
      subscription_id,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
