import { z } from "zod";

export const addCartItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
  size: z.string().trim().max(20).default(""),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(99),
});

export const selectCartItemSchema = z.object({
  selected: z.boolean(),
});
