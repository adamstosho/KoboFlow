export interface RelayerVoucherInput {
  buyer: `0x${string}`;
  merchant: `0x${string}`;
  token: `0x${string}`;
  amount: string; // wei as string
  nonce: string; // decimal string
  expiry: number; // unix seconds as number
}

export interface RelayerRedeemResponse {
  success: boolean;
  data?: {
    txHash: string;
    status: string;
    timestamp: number;
  };
  error?: string;
}

function getBaseUrl() {
  const url = process.env.NEXT_PUBLIC_RELAYER_URL;
  if (!url) throw new Error('NEXT_PUBLIC_RELAYER_URL is not set');
  return url.replace(/\/$/, '');
}

function getHeaders() {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const apiKey = process.env.NEXT_PUBLIC_RELAYER_API_KEY;
  if (apiKey) headers['X-API-Key'] = apiKey;
  return headers;
}

export async function relayerRedeemVoucher(voucher: RelayerVoucherInput, signature: `0x${string}`): Promise<RelayerRedeemResponse> {
  const res = await fetch(`${getBaseUrl()}/api/vouchers/redeem`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ voucher, signature }),
  });
  return res.json();
}

export async function relayerRedeemBatch(vouchers: RelayerVoucherInput[], signatures: `0x${string}`[]) {
  const res = await fetch(`${getBaseUrl()}/api/vouchers/redeem/batch`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ vouchers, signatures }),
  });
  return res.json();
}

export async function relayerGetStatus(buyer: `0x${string}` | string, nonce: string) {
  const res = await fetch(`${getBaseUrl()}/api/vouchers/status/${buyer}/${nonce}`, {
    method: 'GET',
    headers: getHeaders(),
  });
  return res.json();
}

export async function relayerHealthDetailed() {
  const res = await fetch(`${getBaseUrl()}/api/health/detailed`);
  return res.json();
}


