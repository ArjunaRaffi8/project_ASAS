import crypto from "crypto";

export type PaymentStatus = "pending" | "success" | "expired" | "failed" | "refunded";

export type ChargeInput = {
  orderNumber: string;
  amount: number;
};

export type ChargeResult = {
  transactionId: string;
  qrCode: string | null;
  qrImageUrl: string | null;
  expiresAt: Date | null;
  status: PaymentStatus;
  raw: unknown;
};

export type WebhookPayload = {
  order_id: string;
  status_code: string | number;
  gross_amount: string | number;
  transaction_status: string;
  fraud_status?: string;
  signature_key?: string;
  transaction_id?: string;
  [key: string]: unknown;
};

export interface PaymentGateway {
  isConfigured(): boolean;
  createCharge(input: ChargeInput): Promise<ChargeResult>;
  verifyWebhook(payload: WebhookPayload): boolean;
  mapWebhookStatus(payload: WebhookPayload): PaymentStatus;
}

const safeEqual = (left: string, right: string) => {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const QRIS_ACQUIRERS = ["gopay", "airpay shopee"] as const;
type QrisAcquirer = (typeof QRIS_ACQUIRERS)[number];

const resolveAcquirer = (): QrisAcquirer => {
  const configured = (process.env.MIDTRANS_ACQUIRER || "").trim().toLowerCase();
  if (!configured) return "gopay";
  if ((QRIS_ACQUIRERS as readonly string[]).includes(configured)) return configured as QrisAcquirer;
  console.warn(
    `[midtrans] MIDTRANS_ACQUIRER "${configured}" tidak valid; memakai fallback "gopay". Nilai valid: "gopay" atau "airpay shopee".`,
  );
  return "gopay";
};

const MIDTRANS_TIMEZONE_OFFSET = "+07:00";

const parseMidtransTime = (value: unknown): Date | null => {
  if (typeof value === "number") {
    const parsed = new Date(value < 1e12 ? value * 1000 : value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  const hasTimezone = /(?:z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const isoish = trimmed.replace(" ", "T");
  const parsed = new Date(hasTimezone ? isoish : `${isoish}${MIDTRANS_TIMEZONE_OFFSET}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export class PaymentGatewayError extends Error {
  constructor(
    readonly httpStatus: number,
    readonly detail: string,
    readonly messages: string[] = [],
    readonly raw: unknown = null,
  ) {
    super(detail);
    this.name = "PaymentGatewayError";
  }
}

export class MidtransGateway implements PaymentGateway {
  private get serverKey() {
    return process.env.MIDTRANS_SERVER_KEY || "";
  }

  private get baseUrl() {
    return process.env.MIDTRANS_IS_PRODUCTION === "true"
      ? "https://api.midtrans.com"
      : "https://api.sandbox.midtrans.com";
  }

  isConfigured() {
    return this.serverKey.trim().length > 0;
  }

  async createCharge({ orderNumber, amount }: ChargeInput): Promise<ChargeResult> {
    if (!this.isConfigured()) throw new Error("Midtrans server key belum dikonfigurasi");

    const response = await fetch(`${this.baseUrl}/v2/charge`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Basic ${Buffer.from(`${this.serverKey}:`).toString("base64")}`,
      },
      body: JSON.stringify({
        payment_type: "qris",
        transaction_details: {
          order_id: orderNumber,
          gross_amount: amount,
        },
        qris: {
          acquirer: resolveAcquirer(),
        },
      }),
    });

    const text = await response.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null;
    }

    if (!response.ok) {
      const body = (parsed ?? {}) as Record<string, unknown>;
      const messages = Array.isArray(body.error_messages) ? body.error_messages.map(String) : [];
      const statusMessage = typeof body.status_message === "string" ? body.status_message : "";
      const detail =
        messages.join(", ") ||
        statusMessage ||
        text.trim().slice(0, 500) ||
        "Respons kosong dari payment gateway";
      console.error(`[midtrans] POST /v2/charge gagal (HTTP ${response.status}): ${detail}`);
      throw new PaymentGatewayError(response.status, detail, messages, parsed);
    }

    const payload = (parsed ?? {}) as Record<string, unknown>;
    const actions = Array.isArray(payload.actions) ? (payload.actions as Record<string, unknown>[]) : [];
    const qrAction = actions.find((action) => action.name === "generate-qr-code");
    const qrString = payload.qr_string ?? payload.qris_string;
    const expiresAt = parseMidtransTime(payload.expiry_time);

    return {
      transactionId: String(payload.transaction_id || orderNumber),
      qrCode: typeof qrString === "string" ? qrString : null,
      qrImageUrl: typeof qrAction?.url === "string" ? qrAction.url : null,
      expiresAt,
      status: "pending",
      raw: parsed,
    };
  }

  verifyWebhook(payload: WebhookPayload) {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET || this.serverKey;
    if (!secret || !payload.signature_key) return false;

    const expected = crypto
      .createHash("sha512")
      .update(`${payload.order_id}${payload.status_code}${payload.gross_amount}${secret}`)
      .digest("hex");

    return safeEqual(expected, payload.signature_key.toLowerCase());
  }

  mapWebhookStatus(payload: WebhookPayload): PaymentStatus {
    const status = payload.transaction_status?.toLowerCase();
    const fraud = payload.fraud_status?.toLowerCase();

    if (status === "settlement" || (status === "capture" && fraud === "accept")) return "success";
    if (status === "expire") return "expired";
    if (["cancel", "deny", "failure"].includes(status || "")) return "failed";
    return "pending";
  }
}

export const paymentGateway: PaymentGateway = new MidtransGateway();
