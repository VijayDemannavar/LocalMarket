import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';
import PaytmChecksum from 'npm:paytmchecksum@1.5.1';
import { jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const mid = Deno.env.get('PAYTM_MID') ?? '';
    const merchantKey = Deno.env.get('PAYTM_MERCHANT_KEY') ?? '';
    const env = (Deno.env.get('PAYTM_ENV') ?? 'staging').toLowerCase();

    if (!supabaseUrl || !serviceRoleKey || !mid || !merchantKey) {
      return jsonResponse({ error: 'Paytm callback configuration incomplete.' }, 500);
    }

    const contentType = req.headers.get('content-type') ?? '';
    let params: Record<string, string> = {};
    if (contentType.includes('application/x-www-form-urlencoded')) {
      const form = await req.formData();
      form.forEach((v, k) => {
        params[k] = String(v);
      });
    } else {
      params = await req.json();
    }

    const checksum = params.CHECKSUMHASH ?? '';
    const orderId = params.ORDERID ?? '';

    if (!checksum || !orderId) {
      return jsonResponse({ error: 'Missing Paytm callback checksum or ORDERID' }, 400);
    }

    // Official Paytm checksum verification
    const paramsForVerify: Record<string, string> = {};
    for (const [k, v] of Object.entries(params)) {
      if (k !== 'CHECKSUMHASH') paramsForVerify[k] = v;
    }

    const isValid = await PaytmChecksum.verifySignature(paramsForVerify, merchantKey, checksum);
    if (!isValid) {
      return jsonResponse({ error: 'Invalid Paytm CHECKSUMHASH' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: payRow, error: payErr } = await adminClient
      .from('payments')
      .select('id, gateway, amount_inr, currency, status')
      .eq('provider_order_id', orderId)
      .eq('gateway', 'paytm')
      .maybeSingle();

    if (payErr || !payRow) {
      return jsonResponse({ error: 'Paytm payment record not found.' }, 404);
    }

    // Independently query Paytm /v3/order/status before finalizing
    const paytmHost =
      env === 'production'
        ? 'https://securegw.paytm.in'
        : 'https://securegw-stage.paytm.in';

    const statusBody = { mid, orderId };
    const statusSig = await PaytmChecksum.generateSignature(
      JSON.stringify(statusBody),
      merchantKey
    );

    const ptmRes = await fetch(`${paytmHost}/v3/order/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: statusBody, head: { signature: statusSig } }),
    });

    const ptmData = await ptmRes.json();
    const resultStatus = String(ptmData?.body?.resultInfo?.resultStatus ?? 'PENDING');
    const txnAmount = Number(ptmData?.body?.txnAmount ?? 0);
    const txnId = String(ptmData?.body?.txnId ?? orderId);

    if (resultStatus === 'TXN_SUCCESS') {
      if (Math.round(txnAmount * 100) !== Math.round(Number(payRow.amount_inr) * 100)) {
        return jsonResponse({ error: 'Amount mismatch on Paytm status verification.' }, 400);
      }

      const { error: finErr } = await adminClient.rpc('finalize_gateway_payment', {
        p_gateway: 'paytm',
        p_provider_order_id: orderId,
        p_provider_transaction_id: txnId,
        p_provider_checksum: checksum,
        p_expected_amount_inr: Number(payRow.amount_inr),
        p_expected_currency: 'INR',
        p_method: ptmData?.body?.paymentMode ?? 'paytm',
        p_raw_payload: ptmData,
      });
      if (finErr) return jsonResponse({ error: finErr.message }, 500);
    } else if (resultStatus === 'TXN_FAILURE') {
      const { error: failErr } = await adminClient.rpc('fail_gateway_payment', {
        p_gateway: 'paytm',
        p_provider_order_id: orderId,
        p_raw_payload: ptmData,
      });
      if (failErr) return jsonResponse({ error: failErr.message }, 500);
    }

    // Record processed event ONLY after DB transition succeeds
    await adminClient
      .from('payment_webhook_events')
      .upsert(
        {
          event_id: `paytm:${orderId}:${resultStatus}`,
          event_type: resultStatus,
          gateway: 'paytm',
          provider_order_id: orderId,
          provider_transaction_id: txnId,
        },
        { onConflict: 'event_id', ignoreDuplicates: true }
      );

    return jsonResponse({ received: true, result_status: resultStatus }, 200);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Callback error' }, 500);
  }
});
