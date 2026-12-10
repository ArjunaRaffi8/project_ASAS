"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentGateway = exports.MidtransGateway = exports.PaymentGatewayError = void 0;
const crypto_1 = __importDefault(require("crypto"));
const safeEqual = (left, right) => {
    const a = Buffer.from(left);
    const b = Buffer.from(right);
    return a.length === b.length && crypto_1.default.timingSafeEqual(a, b);
};
const QRIS_ACQUIRERS = ["gopay", "airpay shopee"];
const resolveAcquirer = () => {
    const configured = (process.env.MIDTRANS_ACQUIRER || "").trim().toLowerCase();
    if (!configured)
        return "gopay";
    if (QRIS_ACQUIRERS.includes(configured))
        return configured;
    console.warn(`[midtrans] MIDTRANS_ACQUIRER "${configured}" tidak valid; memakai fallback "gopay". Nilai valid: "gopay" atau "airpay shopee".`);
    return "gopay";
};
const MIDTRANS_TIMEZONE_OFFSET = "+07:00";
const parseMidtransTime = (value) => {
    if (typeof value === "number") {
        const parsed = new Date(value < 1e12 ? value * 1000 : value);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    if (typeof value !== "string")
        return null;
    const trimmed = value.trim();
    if (!trimmed)
        return null;
    const hasTimezone = /(?:z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
    const isoish = trimmed.replace(" ", "T");
    const parsed = new Date(hasTimezone ? isoish : `${isoish}${MIDTRANS_TIMEZONE_OFFSET}`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};
class PaymentGatewayError extends Error {
    constructor(httpStatus, detail, messages = [], raw = null) {
        super(detail);
        this.httpStatus = httpStatus;
        this.detail = detail;
        this.messages = messages;
        this.raw = raw;
        this.name = "PaymentGatewayError";
    }
}
exports.PaymentGatewayError = PaymentGatewayError;
class MidtransGateway {
    get serverKey() {
        return process.env.MIDTRANS_SERVER_KEY || "";
    }
    get baseUrl() {
        return process.env.MIDTRANS_IS_PRODUCTION === "true"
            ? "https://api.midtrans.com"
            : "https://api.sandbox.midtrans.com";
    }
    isConfigured() {
        return this.serverKey.trim().length > 0;
    }
    async createCharge({ orderNumber, amount }) {
        if (!this.isConfigured())
            throw new Error("Midtrans server key belum dikonfigurasi");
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
        let parsed = null;
        try {
            parsed = text ? JSON.parse(text) : null;
        }
        catch {
            parsed = null;
        }
        if (!response.ok) {
            const body = (parsed ?? {});
            const messages = Array.isArray(body.error_messages) ? body.error_messages.map(String) : [];
            const statusMessage = typeof body.status_message === "string" ? body.status_message : "";
            const detail = messages.join(", ") ||
                statusMessage ||
                text.trim().slice(0, 500) ||
                "Respons kosong dari payment gateway";
            console.error(`[midtrans] POST /v2/charge gagal (HTTP ${response.status}): ${detail}`);
            throw new PaymentGatewayError(response.status, detail, messages, parsed);
        }
        const payload = (parsed ?? {});
        const actions = Array.isArray(payload.actions) ? payload.actions : [];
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
    verifyWebhook(payload) {
        const secret = process.env.PAYMENT_WEBHOOK_SECRET || this.serverKey;
        if (!secret || !payload.signature_key)
            return false;
        const expected = crypto_1.default
            .createHash("sha512")
            .update(`${payload.order_id}${payload.status_code}${payload.gross_amount}${secret}`)
            .digest("hex");
        return safeEqual(expected, payload.signature_key.toLowerCase());
    }
    mapWebhookStatus(payload) {
        const status = payload.transaction_status?.toLowerCase();
        const fraud = payload.fraud_status?.toLowerCase();
        if (status === "settlement" || (status === "capture" && fraud === "accept"))
            return "success";
        if (status === "expire")
            return "expired";
        if (["cancel", "deny", "failure"].includes(status || ""))
            return "failed";
        return "pending";
    }
}
exports.MidtransGateway = MidtransGateway;
exports.paymentGateway = new MidtransGateway();
