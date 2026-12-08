import { z } from "zod";
import { POST_STATUS } from "../config/schema";

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const slugParamSchema = z.object({
  slug: z.string().trim().min(1),
});

export const postQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(10),
});

const postFields = {
  title: z.string().trim().min(2).max(255),
  content: z.string().trim().min(1),
  imageUrl: z.string().trim().max(2000).nullable().optional(),
  imagePublicId: z.string().trim().max(255).nullable().optional(),
  status: z.enum(POST_STATUS).optional(),
};

export const createPostSchema = z.object(postFields);

export const updatePostSchema = z
  .object(postFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada data yang diperbarui",
  });
