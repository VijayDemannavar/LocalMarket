import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { fetchPhonePeOrderStatus, getPhonePeAccessToken, getPhonePeBaseUrl } from '../_shared/phonepe.ts';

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
      return jsonResponse({ error: 'PhonePe status configuration incomplete.' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) return jsonResponse({ error: 'Unauthorized' }, 401);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const { merchant_transaction_id } = await req.json();
    if (!merchant_transaction_id) return jsonResponse({ error: 'Missing merchant_transaction_id' }, 400);

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: payRow, error: payErr } = await adminClient
      .from('payments')
      .select('id, user_id, gateway, amount_inr, currency, checkout_group_id, subscription_id, status')
      .eq('provider_order_id', merchant_transaction_id)
      .eq('gateway', 'phonepe')
      .eq('user_id', userData.user.id)
      .maybeSingle();

    if (payErr || !payRow) return jsonResponse({ error: 'Payment record not found' }, 404);

    if (payRow.status === 'captured') {
      return jsonResponse({
        code: 'PAYMENT_SUCCESS',
        checkout_group_id: payRow.checkout_group_id,
        subscription_id: payRow.subscription_id,
      });
    }

    const baseUrl = getPhonePeBaseUrl(env);
    const accessToken = await getPhonePeAccessToken(baseUrl, clientId, clientSecret, clientVersion);
    const statusRes = await fetchPhonePeOrderStatus(baseUrl, accessToken, merchant_transaction_id);

    const expectedPaise = Math.round(Number(payRow.amount_inr) * 100);
    if (statusRes.state === 'COMPLETED') {
      if (statusRes.amountPaise !== expectedPaise) {
        return jsonResponse({ error: 'Amount mismatch detected.' }, 400);
      }

      const { error: finErr } = await adminClient.rpc('finalize_gateway_payment', {
        p_gateway: 'phonepe',
        p_provider_order_id: merchant_transaction_id,
        p_provider_transaction_id: statusRes.transactionId,
        p_provider_checksum: 'oauth_v2_verified',
        p_expected_amount_inr: Number(payRow.amount_inr),
        p_expected_currency: 'INR',
        p_method: statusRes.paymentMode,
        p_raw_payload: statusRes.raw,
      });
      if (finErr) return jsonResponse({ error: finErr.message }, 500);

      return jsonResponse({
        code: 'PAYMENT_SUCCESS',
        checkout_group_id: payRow.checkout_group_id,
        subscription_id: payRow.subscription_id,
      });
    }

    if (statusRes.state === 'FAILED') {
      const { error: failErr } = await adminClient.rpc('fail_gateway_payment', {
        p_gateway: 'phonepe',
        p_provider_order_id: merchant_transaction_id,
        p_raw_payload: statusRes.raw,
      });
      if (failErr) return jsonResponse({ error: failErr.message }, 500);

      return jsonResponse({
        code: 'PAYMENT_ERROR',
        checkout_group_id: payRow.checkout_group_id,
        subscription_id: payRow.subscription_id,
      });
    }

    return jsonResponse({
      code: 'PAYMENT_PENDING',
      checkout_group_id: payRow.checkout_group_id,
      subscription_id: payRow.subscription_id,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Status check error' }, 500);
  }
});
