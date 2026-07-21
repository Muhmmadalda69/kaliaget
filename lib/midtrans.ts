import { createHash, timingSafeEqual } from "node:crypto";

type SnapOrder = {
  orderNumber: string;
  total: number;
  buyerName: string;
  email: string;
  whatsapp: string;
  participants: { ticketTypeName: string; price: number }[];
};

function config() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
  const production = process.env.MIDTRANS_IS_PRODUCTION === "true";
  if (!serverKey || !clientKey) {
    throw new Error("Konfigurasi Midtrans belum lengkap.");
  }
  return { serverKey, clientKey, production };
}

export function publicMidtransConfig() {
  const { clientKey, production } = config();
  return {
    clientKey,
    snapJsUrl: production
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js",
    environment: production ? "production" : "sandbox",
  };
}

export async function createSnapTransaction(order: SnapOrder) {
  const { serverKey, production } = config();
  const duration = Math.max(
    5,
    Math.min(Number(process.env.MIDTRANS_EXPIRY_MINUTES || 1440), 10080)
  );
  const endpoint = production
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: order.orderNumber,
        gross_amount: order.total,
      },
      customer_details: {
        first_name: order.buyerName,
        email: order.email,
        phone: order.whatsapp,
      },
      item_details: order.participants.map((participant, index) => ({
        id: `ticket-${index + 1}`,
        price: participant.price,
        quantity: 1,
        name: participant.ticketTypeName.slice(0, 50),
      })),
      expiry: { unit: "minutes", duration },
    }),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || !json.token) {
    throw new Error(json.error_messages?.[0] || "Gagal membuat transaksi Midtrans.");
  }
  return {
    token: String(json.token),
    redirectUrl: String(json.redirect_url || ""),
    expiresAt: new Date(Date.now() + duration * 60_000),
    ...publicMidtransConfig(),
  };
}

export function verifyMidtransSignature(notification: Record<string, unknown>) {
  const { serverKey } = config();
  let grossAmount = String(notification.gross_amount ?? "");
  const parsedAmount = Number(notification.gross_amount);
  if (!isNaN(parsedAmount)) {
    grossAmount = parsedAmount.toFixed(2);
  }
  const input = `${notification.order_id ?? ""}${notification.status_code ?? ""}${grossAmount}${serverKey}`;
  const expected = createHash("sha512").update(input).digest("hex");
  const received = String(notification.signature_key ?? "");
  if (expected.length !== received.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}

export async function getMidtransStatus(orderId: string) {
  const { serverKey, production } = config();
  const endpoint = production
    ? `https://api.midtrans.com/v2/${encodeURIComponent(orderId)}/status`
    : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(orderId)}/status`;
  const response = await fetch(endpoint, {
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
    },
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Gagal memverifikasi status Midtrans.");
  return json as Record<string, unknown>;
}
