"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.webhookSchema = exports.orderStatusSchema = exports.checkoutSchema = void 0;
const zod_1 = require("zod");
const schema_1 = require("../config/schema");
exports.checkoutSchema = zod_1.z.object({
    recipientName: zod_1.z.string().trim().min(2).max(100),
    phone: zod_1.z
        .string()
        .trim()
        .regex(/^[0-9+\-() ]{8,30}$/, "Nomor telepon tidak valid"),
    addressLine: zod_1.z.string().trim().min(5).max(500),
    city: zod_1.z.string().trim().min(2).max(100),
    province: zod_1.z.string().trim().min(2).max(100),
    postalCode: zod_1.z.string().trim().regex(/^\d{5}$/, "Kode pos harus 5 digit"),
    note: zod_1.z.string().trim().max(500).optional(),
    paymentMethod: zod_1.z.literal("qris"),
});
exports.orderStatusSchema = zod_1.z.object({
    status: zod_1.z.enum(schema_1.ORDER_STATUS),
});
exports.webhookSchema = zod_1.z.object({
    order_id: zod_1.z.string().min(1),
    status_code: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]),
    gross_amount: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]),
    transaction_status: zod_1.z.string().min(1),
    fraud_status: zod_1.z.string().optional(),
    signature_key: zod_1.z.string().optional(),
    transaction_id: zod_1.z.string().optional(),
});
