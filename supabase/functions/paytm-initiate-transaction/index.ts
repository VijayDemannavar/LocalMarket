import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';
import PaytmChecksum from 'npm:paytmchecksum@1.5.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const mid = Deno.env.get('PAYTM_MID') ?? '';
    const merchantKey = Deno.env.get('PAYTM_MERCHANT_KEY') ?? '';
    const website = Deno.env.get('PAYTM_WEBSITE') ?? 'WEBSTAGING';
    const env = (Deno.env.get('PAYTM_ENV') ?? 'staging').toLowerCase();

    if (!supabaseUrl || !anonKey || !serviceRoleKey || !mid || !merchantKey) {
      return jsonResponse({ error: 'Paytm merchant credentials are not configured.' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) return jsonResponse({ error: 'Unauthorized' }, 401);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const body = await req.json();
    const purpose = body.purpose === 'vendor_subscription' ? 'vendor_subscription' : 'order_checkout';
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    let totalInr = 0;
    let checkoutGroupId: string | null = null;
    let subscriptionId: string | null = null;
    let orderId = '';

    if (purpose === 'vendor_subscription') {
      subscriptionId = String(body.subscription_id ?? '');
      if (!subscriptionId) return jsonResponse({ error: 'Missing subscription_id' }, 400);

      const { data: subRow, error: subErr } = await adminClient
        .from('vendor_subscriptions')
        .select('id, vendor_id, status, amount_inr')
        .eq('id', subscriptionId)
        .eq('vendor_id', userData.user.id)
        .maybeSingle();

      if (subErr || !subRow || !['not_requested', 'pending_payment'].includes(subRow.status)) {
        return jsonResponse({ error: 'Subscription is not eligible for payment.' }, 400);
      }

      totalInr = Number(subRow.amount_inr ?? 999);
      orderId = `PTMSUB_${subscriptionId.replace(/-/g, '').slice(0, 16)}_${crypto.randomUUID().slice(0, 8)}`;

      const { error: insertSubPayErr } = await adminClient.from('payments').insert({
        user_id: userData.user.id,
        purpose,
        checkout_group_id: null,
        subscription_id: subscriptionId,
        gateway: 'paytm',
        provider_order_id: orderId,
        amount_inr: totalInr,
        currency: 'INR',
        status: 'created',
      });

      if (insertSubPayErr) {
        return jsonResponse({ error: `Could not record payment intent: ${insertSubPayErr.message}` }, 500);
      }
    } else {
      const { items, shipping_address, coupon_code, idempotency_key } = body;
      if (!idempotency_key || !Array.isArray(items) || items.length === 0 || !shipping_address) {
        return jsonResponse({ error: 'Missing required checkout payload.' }, 400);
      }

      checkoutGroupId = String(idempotency_key);
      orderId = `PTMORD_${checkoutGroupId.replace(/-/g, '').slice(0, 20)}_${crypto.randomUUID().slice(0, 6)}`;

      const { data: rpcData, error: rpcErr } = await adminClient.rpc('create_checkout_with_payment_intent', {
        p_customer_id: userData.user.id,
        p_items: items,
        p_shipping_address: shipping_address,
        p_coupon_code: coupon_code ?? null,
        p_payment_method: 'paytm',
        p_idempotency_key: idempotency_key,
        p_provider_order_id: orderId,
      });

      if (rpcErr || !rpcData) {
        return jsonResponse({ error: rpcErr?.message ?? 'Failed to initialize checkout payment.' }, 400);
      }

      if (rpcData.existing_payment) {
        return jsonResponse(
          {
            error: `An active ${rpcData.existing_gateway} payment (${rpcData.existing_provider_order_id}) already exists for this checkout.`,
            existing_provider_order_id: rpcData.existing_provider_order_id,
          },
          409
        );
      }

      totalInr = Number(rpcData.total_inr);
    }

    const paytmHost =
      env === 'production'
        ? 'https://securegw.paytm.in'
        : 'https://securegw-stage.paytm.in';

    const paytmBody = {
      requestType: 'Payment',
      mid,
      websiteName: website,
      orderId,
      callbackUrl: `${supabaseUrl}/functions/v1/paytm-callback`,
      txnAmount: {
        value: totalInr.toFixed(2),
        currency: 'INR',
      },
      userInfo: {
        custId: userData.user.id,
      },
    };

    const signature = await PaytmChecksum.generateSignature(
      JSON.stringify(paytmBody),
      merchantKey
    );

    const ptmRes = await fetch(
      `${paytmHost}/theia/api/v1/initiateTransaction?mid=${encodeURIComponent(mid)}&orderId=${encodeURIComponent(orderId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body: paytmBody,
          head: { signature },
        }),
      }
    );

    const ptmData = await ptmRes.json();
    const txnToken = ptmData?.body?.txnToken;
    if (!ptmRes.ok || !txnToken) {
      await adminClient.rpc('fail_gateway_payment', {
        p_gateway: 'paytm',
        p_provider_order_id: orderId,
        p_raw_payload: ptmData,
      });
      return jsonResponse(
        { error: ptmData?.body?.resultInfo?.resultMsg ?? 'Paytm initiateTransaction failed.' },
        502
      );
    }

    return jsonResponse({
      mid,
      order_id: orderId,
      txn_token: txnToken,
      amount: totalInr.toFixed(2),
      paytm_host: paytmHost,
      checkout_group_id: checkoutGroupId,
      subscription_id: subscriptionId,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
