import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';
import { jsonResponse } from '../_shared/cors.ts';
import { sha256Hex, timingSafeEqualHex } from '../_shared/crypto.ts';
import { fetchPhonePeOrderStatus, getPhonePeAccessToken, getPhonePeBaseUrl } from '../_shared/phonepe.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const clientId = Deno.env.get('PHONEPE_CLIENT_ID') ?? '';
    const clientSecret = Deno.env.get('PHONEPE_CLIENT_SECRET') ?? '';
    const clientVersion = Deno.env.get('PHONEPE_CLIENT_VERSION') ?? '1';
    const env = Deno.env.get('PHONEPE_ENV') ?? 'sandbox';
    const webhookUser = Deno.env.get('PHONEPE_WEBHOOK_USERNAME') ?? '';
    const webhookPass = Deno.env.get('PHONEPE_WEBHOOK_PASSWORD') ?? '';

    if (!supabaseUrl || !serviceRoleKey || !clientId || !clientSecret || !webhookUser || !webhookPass) {
      return jsonResponse({ error: 'PhonePe webhook configuration incomplete.' }, 500);
    }

    // Verify PhonePe v2 Webhook Authorization header: SHA256(username:password)
    const authHeader = req.headers.get('authorization') ?? '';
    const expectedHash = await sha256Hex(`${webhookUser}:${webhookPass}`);
    if (!authHeader || !timingSafeEqualHex(authHeader.toLowerCase(), expectedHash.toLowerCase())) {
      return jsonResponse({ error: 'Invalid PhonePe webhook Authorization' }, 401);
    }

    const body = await req.json();
    const merchantOrderId = String(body?.payload?.merchantOrderId ?? body?.merchantOrderId ?? '');
    if (!merchantOrderId) {
      return jsonResponse({ error: 'Missing merchantOrderId' }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: payRow, error: payErr } = await adminClient
      .from('payments')
      .select('id, gateway, amount_inr, currency, status')
      .eq('provider_order_id', merchantOrderId)
      .eq('gateway', 'phonepe')
      .maybeSingle();

    if (payErr || !payRow) {
      return jsonResponse({ error: 'PhonePe payment record not found.' }, 404);
    }

    // Independently verify transaction state with PhonePe v2 Status API
    const baseUrl = getPhonePeBaseUrl(env);
    const accessToken = await getPhonePeAccessToken(baseUrl, clientId, clientSecret, clientVersion);
    const statusRes = await fetchPhonePeOrderStatus(baseUrl, accessToken, merchantOrderId);

    const expectedPaise = Math.round(Number(payRow.amount_inr) * 100);
    if (statusRes.state === 'COMPLETED') {
      if (statusRes.amountPaise !== expectedPaise) {
        return jsonResponse({ error: 'Amount mismatch on PhonePe status check.' }, 400);
      }

      const { error: finErr } = await adminClient.rpc('finalize_gateway_payment', {
        p_gateway: 'phonepe',
        p_provider_order_id: merchantOrderId,
        p_provider_transaction_id: statusRes.transactionId,
        p_provider_checksum: authHeader,
        p_expected_amount_inr: Number(payRow.amount_inr),
        p_expected_currency: 'INR',
        p_method: statusRes.paymentMode,
        p_raw_payload: statusRes.raw,
      });

      if (finErr) return jsonResponse({ error: finErr.message }, 500);
    } else if (statusRes.state === 'FAILED') {
      const { error: failErr } = await adminClient.rpc('fail_gateway_payment', {
        p_gateway: 'phonepe',
        p_provider_order_id: merchantOrderId,
        p_raw_payload: statusRes.raw,
      });
      if (failErr) return jsonResponse({ error: failErr.message }, 500);
    }

    // Record processed event ONLY after DB transition succeeds
    await adminClient
      .from('payment_webhook_events')
      .upsert(
        {
          event_id: `phonepe:${merchantOrderId}:${statusRes.state}`,
          event_type: statusRes.state,
          gateway: 'phonepe',
          provider_order_id: merchantOrderId,
          provider_transaction_id: statusRes.transactionId,
        },
        { onConflict: 'event_id', ignoreDuplicates: true }
      );

    return jsonResponse({ received: true, state: statusRes.state }, 200);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Callback error' }, 500);
  }
});
