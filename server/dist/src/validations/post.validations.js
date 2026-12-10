"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updatePostSchema = exports.createPostSchema = exports.postQuerySchema = exports.slugParamSchema = exports.idParamSchema = void 0;
const zod_1 = require("zod");
const schema_1 = require("../config/schema");
exports.idParamSchema = zod_1.z.object({
    id: zod_1.z.coerce.number().int().positive(),
});
exports.slugParamSchema = zod_1.z.object({
    slug: zod_1.z.string().trim().min(1),
});
exports.postQuerySchema = zod_1.z.object({
    search: zod_1.z.string().trim().max(100).optional(),
    page: zod_1.z.coerce.number().int().positive().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(50).default(10),
});
const postFields = {
    title: zod_1.z.string().trim().min(2).max(255),
    content: zod_1.z.string().trim().min(1),
    imageUrl: zod_1.z.string().trim().max(2000).nullable().optional(),
    imagePublicId: zod_1.z.string().trim().max(255).nullable().optional(),
    status: zod_1.z.enum(schema_1.POST_STATUS).optional(),
};
exports.createPostSchema = zod_1.z.object(postFields);
exports.updatePostSchema = zod_1.z
    .object(postFields)
    .partial()
    .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada data yang diperbarui",
});
