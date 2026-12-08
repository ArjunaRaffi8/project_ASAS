"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentGateway = exports.MidtransGateway = void 0;
const crypto_1 = __importDefault(require("crypto"));
const safeEqual = (left, right) => {
    const a = Buffer.from(left);
    const b = Buffer.from(right);
    return a.length === b.length && crypto_1.default.timingSafeEqual(a, b);
};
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
                    acquirer: process.env.MIDTRANS_ACQUIRER || "gopay",
                },
            }),
        });
        const raw = await response.json();
        if (!response.ok) {
            const messages = Array.isArray(raw.error_messages) ? raw.error_messages.join(", ") : "";
            throw new Error(messages || "Gagal membuat charge QRIS di payment gateway");
        }
        const payload = raw;
        const actions = Array.isArray(payload.actions) ? payload.actions : [];
        const qrAction = actions.find((action) => action.name === "generate-qr-code");
        const expiry = payload.expiry_time ? new Date(String(payload.expiry_time)) : null;
        return {
            transactionId: String(payload.transaction_id || orderNumber),
            qrCode: typeof payload.qris_string === "string" ? payload.qris_string : null,
            qrImageUrl: typeof qrAction?.url === "string" ? qrAction.url : null,
            expiresAt: expiry && !Number.isNaN(expiry.getTime()) ? expiry : null,
            status: "pending",
            raw,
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
