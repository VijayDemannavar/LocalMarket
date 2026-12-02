import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getPhonePeAccessToken, getPhonePeBaseUrl } from '../_shared/phonepe.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const clientId = Deno.env.get('PHONEPE_CLIENT_ID') ?? '';
    const clientSecret = Deno.env.get('PHONEPE_CLIENT_SECRET') ?? '';
    const clientVersion = Deno.env.get('PHONEPE_CLIENT_VERSION') ?? '1';
    const env = Deno.env.get('PHONEPE_ENV') ?? 'sandbox';

    if (!supabaseUrl || !anonKey || !serviceRoleKey || !clientId || !clientSecret) {
      return jsonResponse({ error: 'PhonePe v2 OAuth credentials are not configured.' }, 500);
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
    const redirectBase = typeof body.redirect_url === 'string' ? body.redirect_url : '';
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    let totalInr = 0;
    let checkoutGroupId: string | null = null;
    let subscriptionId: string | null = null;
    let merchantOrderId = '';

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
      merchantOrderId = `LMSUB_${subscriptionId.replace(/-/g, '').slice(0, 16)}_${crypto.randomUUID().slice(0, 8)}`;

      const { error: insertSubPayErr } = await adminClient.from('payments').insert({
        user_id: userData.user.id,
        purpose,
        checkout_group_id: null,
        subscription_id: subscriptionId,
        gateway: 'phonepe',
        provider_order_id: merchantOrderId,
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
      merchantOrderId = `LMORD_${checkoutGroupId.replace(/-/g, '').slice(0, 22)}_${crypto.randomUUID().slice(0, 6)}`;

      const { data: rpcData, error: rpcErr } = await adminClient.rpc('create_checkout_with_payment_intent', {
        p_customer_id: userData.user.id,
        p_items: items,
        p_shipping_address: shipping_address,
        p_coupon_code: coupon_code ?? null,
        p_payment_method: 'phonepe',
        p_idempotency_key: idempotency_key,
        p_provider_order_id: merchantOrderId,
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

    const baseUrl = getPhonePeBaseUrl(env);
    const accessToken = await getPhonePeAccessToken(baseUrl, clientId, clientSecret, clientVersion);

    const separator = redirectBase.includes('?') ? '&' : '?';
    const finalRedirectUrl = redirectBase
      ? `${redirectBase}${separator}txnId=${encodeURIComponent(merchantOrderId)}`
      : `${supabaseUrl}/functions/v1/phonepe-callback`;

    const ppRes = await fetch(`${baseUrl}/checkout/v2/pay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `O-Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        merchantOrderId,
        amount: Math.round(totalInr * 100),
        paymentFlow: {
          type: 'PG_CHECKOUT',
          merchantUrls: { redirectUrl: finalRedirectUrl },
        },
      }),
    });

    const ppData = await ppRes.json();
    if (!ppRes.ok || !ppData?.redirectUrl) {
      await adminClient.rpc('fail_gateway_payment', {
        p_gateway: 'phonepe',
        p_provider_order_id: merchantOrderId,
        p_raw_payload: ppData,
      });
      return jsonResponse({ error: ppData?.message ?? 'PhonePe v2 checkout creation failed.' }, 502);
    }

    return jsonResponse({
      merchant_transaction_id: merchantOrderId,
      redirect_url: ppData.redirectUrl,
      checkout_group_id: checkoutGroupId,
      subscription_id: subscriptionId,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
