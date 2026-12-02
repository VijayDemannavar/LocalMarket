import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { hmacSha256Hex, timingSafeEqualHex } from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';

    if (!supabaseUrl || !serviceRoleKey || !razorpayKeySecret) {
      return jsonResponse({ error: 'Server payment verification config incomplete.' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, method } = await req.json();
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return jsonResponse({ error: 'Missing Razorpay verification fields.' }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Ensure the payment belongs to the authenticated customer
    const { data: paymentRow, error: payLookupErr } = await adminClient
      .from('payments')
      .select('id, user_id, purpose, checkout_group_id, subscription_id, status')
      .eq('razorpay_order_id', razorpay_order_id)
      .maybeSingle();

    if (payLookupErr || !paymentRow || paymentRow.user_id !== userData.user.id) {
      return jsonResponse({ error: 'Payment record not found for this user.' }, 404);
    }

    // Cryptographic HMAC-SHA256 signature verification
    const expectedSig = await hmacSha256Hex(
      razorpayKeySecret,
      `${razorpay_order_id}|${razorpay_payment_id}`
    );

    if (!timingSafeEqualHex(expectedSig, String(razorpay_signature))) {
      return jsonResponse({ error: 'Invalid payment signature.' }, 400);
    }

    const rpcName =
      paymentRow.purpose === 'vendor_subscription'
        ? 'finalize_subscription_payment'
        : 'finalize_razorpay_payment';

    const { error: finErr } = await adminClient.rpc(rpcName, {
      p_razorpay_order_id: razorpay_order_id,
      p_razorpay_payment_id: razorpay_payment_id,
      p_razorpay_signature: razorpay_signature,
      p_method: method ?? 'razorpay',
    });

    if (finErr) {
      return jsonResponse({ error: finErr.message }, 500);
    }

    return jsonResponse({
      verified: true,
      purpose: paymentRow.purpose,
      checkout_group_id: paymentRow.checkout_group_id,
      subscription_id: paymentRow.subscription_id,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
