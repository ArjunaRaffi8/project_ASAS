import { z } from "zod";
import { ORDER_STATUS } from "../config/schema";

export const checkoutSchema = z.object({
  recipientName: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-() ]{8,30}$/, "Nomor telepon tidak valid"),
  addressLine: z.string().trim().min(5).max(500),
  city: z.string().trim().min(2).max(100),
  province: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().regex(/^\d{5}$/, "Kode pos harus 5 digit"),
  note: z.string().trim().max(500).optional(),
  paymentMethod: z.literal("qris"),
});

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUS),
});

export const webhookSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.union([z.string(), z.number()]),
  gross_amount: z.union([z.string(), z.number()]),
  transaction_status: z.string().min(1),
  fraud_status: z.string().optional(),
  signature_key: z.string().optional(),
  transaction_id: z.string().optional(),
});

export type WebhookInput = z.infer<typeof webhookSchema>;
