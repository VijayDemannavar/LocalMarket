export function getPhonePeBaseUrl(env: string): string {
  return env.toLowerCase() === 'production'
    ? 'https://api.phonepe.com/apis/pg'
    : 'https://api-preprod.phonepe.com/apis/pg-sandbox';
}

export async function getPhonePeAccessToken(
  baseUrl: string,
  clientId: string,
  clientSecret: string,
  clientVersion: string
): Promise<string> {
  const form = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    client_version: clientVersion || '1',
    grant_type: 'client_credentials',
  });

  const res = await fetch(`${baseUrl}/v1/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  const data = await res.json();
  if (!res.ok || !data?.access_token) {
    throw new Error(data?.message ?? 'Failed to obtain PhonePe OAuth access token.');
  }
  return String(data.access_token);
}

export async function fetchPhonePeOrderStatus(
  baseUrl: string,
  accessToken: string,
  merchantOrderId: string
): Promise<{
  state: string;
  amountPaise: number;
  transactionId: string;
  paymentMode: string;
  raw: Record<string, unknown>;
}> {
  const res = await fetch(
    `${baseUrl}/checkout/v2/order/${encodeURIComponent(merchantOrderId)}/status`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `O-Bearer ${accessToken}`,
      },
    }
  );

  const raw = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(String(raw?.message ?? 'PhonePe status API request failed.'));
  }

  const paymentDetails = Array.isArray(raw.paymentDetails)
    ? (raw.paymentDetails[0] as Record<string, unknown> | undefined)
    : undefined;

  return {
    state: String(raw.state ?? 'PENDING'),
    amountPaise: Number(raw.amount ?? 0),
    transactionId: String(paymentDetails?.transactionId ?? raw.orderId ?? merchantOrderId),
    paymentMode: String(paymentDetails?.paymentMode ?? 'phonepe'),
    raw,
  };
}
