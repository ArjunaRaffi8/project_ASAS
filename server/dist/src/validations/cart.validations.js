"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.selectCartItemSchema = exports.updateCartItemSchema = exports.addCartItemSchema = void 0;
const zod_1 = require("zod");
exports.addCartItemSchema = zod_1.z.object({
    productId: zod_1.z.coerce.number().int().positive(),
    quantity: zod_1.z.coerce.number().int().min(1).max(99).default(1),
    size: zod_1.z.string().trim().max(20).default(""),
});
exports.updateCartItemSchema = zod_1.z.object({
    quantity: zod_1.z.coerce.number().int().min(1).max(99),
});
exports.selectCartItemSchema = zod_1.z.object({
    selected: zod_1.z.boolean(),
});
