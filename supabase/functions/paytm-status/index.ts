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
    const env = (Deno.env.get('PAYTM_ENV') ?? 'staging').toLowerCase();

    if (!supabaseUrl || !anonKey || !serviceRoleKey || !mid || !merchantKey) {
      return jsonResponse({ error: 'Paytm status configuration incomplete.' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) return jsonResponse({ error: 'Unauthorized' }, 401);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const { order_id } = await req.json();
    if (!order_id) return jsonResponse({ error: 'Missing order_id' }, 400);

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: payRow, error: payErr } = await adminClient
      .from('payments')
      .select('id, user_id, gateway, amount_inr, currency, checkout_group_id, subscription_id, status')
      .eq('provider_order_id', order_id)
      .eq('gateway', 'paytm')
      .eq('user_id', userData.user.id)
      .maybeSingle();

    if (payErr || !payRow) return jsonResponse({ error: 'Payment record not found' }, 404);

    if (payRow.status === 'captured') {
      return jsonResponse({
        result_status: 'TXN_SUCCESS',
        checkout_group_id: payRow.checkout_group_id,
        subscription_id: payRow.subscription_id,
      });
    }

    const paytmHost =
      env === 'production'
        ? 'https://securegw.paytm.in'
        : 'https://securegw-stage.paytm.in';

    const statusBody = { mid, orderId: order_id };
    const signature = await PaytmChecksum.generateSignature(
      JSON.stringify(statusBody),
      merchantKey
    );

    const ptmRes = await fetch(`${paytmHost}/v3/order/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: statusBody, head: { signature } }),
    });

    const ptmData = await ptmRes.json();
    const resultStatus = String(ptmData?.body?.resultInfo?.resultStatus ?? 'PENDING');
    const txnAmount = Number(ptmData?.body?.txnAmount ?? 0);
    const txnId = String(ptmData?.body?.txnId ?? order_id);

    if (resultStatus === 'TXN_SUCCESS') {
      if (Math.round(txnAmount * 100) !== Math.round(Number(payRow.amount_inr) * 100)) {
        return jsonResponse({ error: 'Paytm amount mismatch detected.' }, 400);
      }

      const { error: finErr } = await adminClient.rpc('finalize_gateway_payment', {
        p_gateway: 'paytm',
        p_provider_order_id: order_id,
        p_provider_transaction_id: txnId,
        p_provider_checksum: signature,
        p_expected_amount_inr: Number(payRow.amount_inr),
        p_expected_currency: 'INR',
        p_method: ptmData?.body?.paymentMode ?? 'paytm',
        p_raw_payload: ptmData,
      });
      if (finErr) return jsonResponse({ error: finErr.message }, 500);
    } else if (resultStatus === 'TXN_FAILURE') {
      const { error: failErr } = await adminClient.rpc('fail_gateway_payment', {
        p_gateway: 'paytm',
        p_provider_order_id: order_id,
        p_raw_payload: ptmData,
      });
      if (failErr) return jsonResponse({ error: failErr.message }, 500);
    }

    return jsonResponse({
      result_status: resultStatus,
      checkout_group_id: payRow.checkout_group_id,
      subscription_id: payRow.subscription_id,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Status check error' }, 500);
  }
});
