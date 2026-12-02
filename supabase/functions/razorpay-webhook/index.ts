import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';
import { jsonResponse } from '../_shared/cors.ts';
import { hmacSha256Hex, timingSafeEqualHex } from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') ?? '';

    if (!supabaseUrl || !serviceRoleKey || !webhookSecret) {
      return jsonResponse({ error: 'Webhook configuration incomplete.' }, 500);
    }

    const signature = req.headers.get('x-razorpay-signature') ?? '';
    const eventId = req.headers.get('x-razorpay-event-id') ?? '';
    const rawBody = await req.text();

    const expectedSig = await hmacSha256Hex(webhookSecret, rawBody);
    if (!timingSafeEqualHex(expectedSig, signature)) {
      return jsonResponse({ error: 'Invalid webhook signature' }, 401);
    }

    const payload = JSON.parse(rawBody);
    const eventType = String(payload.event ?? '');
    const paymentEntity = payload?.payload?.payment?.entity;
    const refundEntity = payload?.payload?.refund?.entity;
    const rzpOrderId = paymentEntity?.order_id ?? null;
    const rzpPaymentId = paymentEntity?.id ?? refundEntity?.payment_id ?? null;

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Strict webhook idempotency using x-razorpay-event-id
    if (eventId) {
      const { error: dedupErr } = await adminClient.from('payment_webhook_events').insert({
        event_id: eventId,
        event_type: eventType,
        razorpay_order_id: rzpOrderId,
        razorpay_payment_id: rzpPaymentId,
      });

      if (dedupErr && dedupErr.code === '23505') {
        return jsonResponse({ received: true, duplicate: true }, 200);
      }
    }

    if (eventType === 'payment.captured' && rzpOrderId && rzpPaymentId) {
      const { data: paymentRow } = await adminClient
        .from('payments')
        .select('purpose')
        .eq('razorpay_order_id', rzpOrderId)
        .maybeSingle();

      const rpcName =
        paymentRow?.purpose === 'vendor_subscription'
          ? 'finalize_subscription_payment'
          : 'finalize_razorpay_payment';

      await adminClient.rpc(rpcName, {
        p_razorpay_order_id: rzpOrderId,
        p_razorpay_payment_id: rzpPaymentId,
        p_razorpay_signature: signature,
        p_method: paymentEntity?.method ?? 'razorpay',
        p_raw_payload: payload,
      });
    } else if (eventType === 'payment.failed' && rzpOrderId) {
      await adminClient.rpc('fail_razorpay_payment', {
        p_razorpay_order_id: rzpOrderId,
        p_raw_payload: payload,
      });
    } else if (eventType === 'refund.processed' && refundEntity?.id) {
      await adminClient
        .from('refunds')
        .update({ status: 'processed' })
        .eq('razorpay_refund_id', refundEntity.id);
    }

    return jsonResponse({ received: true }, 200);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Webhook error' }, 500);
  }
});
