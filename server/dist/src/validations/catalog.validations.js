"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateStockSchema = exports.updateProductSchema = exports.createProductSchema = exports.productQuerySchema = exports.updateCategorySchema = exports.createCategorySchema = exports.categoryQuerySchema = exports.booleanQuery = exports.slugParamSchema = exports.idParamSchema = void 0;
const zod_1 = require("zod");
const schema_1 = require("../config/schema");
exports.idParamSchema = zod_1.z.object({
    id: zod_1.z.coerce.number().int().positive(),
});
exports.slugParamSchema = zod_1.z.object({
    slug: zod_1.z.string().trim().min(1),
});
exports.booleanQuery = zod_1.z
    .enum(["true", "false"])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === "true"));
exports.categoryQuerySchema = zod_1.z.object({
    includeInactive: exports.booleanQuery.default(false),
});
const categoryFields = {
    name: zod_1.z.string().trim().min(2).max(100),
    slug: zod_1.z.string().trim().min(1).max(100).optional(),
    description: zod_1.z.string().trim().max(1000).nullable().optional(),
    imageUrl: zod_1.z.string().trim().max(2000).nullable().optional(),
};
exports.createCategorySchema = zod_1.z.object({
    ...categoryFields,
    isActive: zod_1.z.boolean().default(true),
});
exports.updateCategorySchema = zod_1.z
    .object({
    ...categoryFields,
    isActive: zod_1.z.boolean().optional(),
})
    .partial()
    .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada data yang diperbarui",
});
exports.productQuerySchema = zod_1.z.object({
    search: zod_1.z.string().trim().max(100).optional(),
    category: zod_1.z.string().trim().max(100).optional(),
    minPrice: zod_1.z.coerce.number().int().min(0).optional(),
    maxPrice: zod_1.z.coerce.number().int().min(0).optional(),
    sort: zod_1.z.enum(["newest", "price_asc", "price_desc", "best", "name_asc"]).default("newest"),
    badge: zod_1.z.enum(schema_1.PRODUCT_BADGES).optional(),
    featured: exports.booleanQuery,
    includeInactive: exports.booleanQuery.default(false),
    page: zod_1.z.coerce.number().int().positive().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(50).default(12),
});
const productFields = {
    name: zod_1.z.string().trim().min(2).max(180),
    slug: zod_1.z.string().trim().min(1).max(180).optional(),
    categoryId: zod_1.z.coerce.number().int().positive(),
    description: zod_1.z.string().trim().min(1).max(5000),
    price: zod_1.z.coerce.number().int().positive(),
    compareAtPrice: zod_1.z.coerce.number().int().positive().nullable().optional(),
    stock: zod_1.z.coerce.number().int().min(0),
    soldCount: zod_1.z.coerce.number().int().min(0).optional(),
    imageUrl: zod_1.z.string().trim().max(2000),
    gallery: zod_1.z.array(zod_1.z.string().trim().min(1)).max(10).optional(),
    sizes: zod_1.z.array(zod_1.z.string().trim().min(1)).max(20).optional(),
    badge: zod_1.z.enum(schema_1.PRODUCT_BADGES).nullable().optional(),
    isActive: zod_1.z.boolean(),
    isFeatured: zod_1.z.boolean(),
};
exports.createProductSchema = zod_1.z.object({
    ...productFields,
    stock: productFields.stock.default(0),
    imageUrl: productFields.imageUrl.default(""),
    isActive: productFields.isActive.default(true),
    isFeatured: productFields.isFeatured.default(false),
});
exports.updateProductSchema = zod_1.z
    .object(productFields)
    .partial()
    .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada data yang diperbarui",
});
exports.updateStockSchema = zod_1.z.object({
    stock: zod_1.z.coerce.number().int().min(0),
});
