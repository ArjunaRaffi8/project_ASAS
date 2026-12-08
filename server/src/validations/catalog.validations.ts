import { z } from "zod";
import { PRODUCT_BADGES } from "../config/schema";

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const slugParamSchema = z.object({
  slug: z.string().trim().min(1),
});

export const booleanQuery = z
  .enum(["true", "false"])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === "true"));

export const categoryQuerySchema = z.object({
  includeInactive: booleanQuery.default(false),
});

const categoryFields = {
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  imageUrl: z.string().trim().max(2000).nullable().optional(),
};

export const createCategorySchema = z.object({
  ...categoryFields,
  isActive: z.boolean().default(true),
});

export const updateCategorySchema = z
  .object({
    ...categoryFields,
    isActive: z.boolean().optional(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada data yang diperbarui",
  });

export const productQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "best", "name_asc"]).default("newest"),
  badge: z.enum(PRODUCT_BADGES).optional(),
  featured: booleanQuery,
  includeInactive: booleanQuery.default(false),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(12),
});

const productFields = {
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().min(1).max(180).optional(),
  categoryId: z.coerce.number().int().positive(),
  description: z.string().trim().min(1).max(5000),
  price: z.coerce.number().int().positive(),
  compareAtPrice: z.coerce.number().int().positive().nullable().optional(),
  stock: z.coerce.number().int().min(0),
  soldCount: z.coerce.number().int().min(0).optional(),
  imageUrl: z.string().trim().max(2000),
  gallery: z.array(z.string().trim().min(1)).max(10).optional(),
  sizes: z.array(z.string().trim().min(1)).max(20).optional(),
  badge: z.enum(PRODUCT_BADGES).nullable().optional(),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
};

export const createProductSchema = z.object({
  ...productFields,
  stock: productFields.stock.default(0),
  imageUrl: productFields.imageUrl.default(""),
  isActive: productFields.isActive.default(true),
  isFeatured: productFields.isFeatured.default(false),
});

export const updateProductSchema = z
  .object(productFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada data yang diperbarui",
  });

export const updateStockSchema = z.object({
  stock: z.coerce.number().int().min(0),
});
