"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.changePasswordSchema = exports.profileSchema = exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
exports.registerSchema = zod_1.z.object({
    username: zod_1.z.string().trim().min(3).max(50),
    email: zod_1.z.string().trim().toLowerCase().email().max(100),
    password: zod_1.z.string().min(6).max(100),
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().trim().toLowerCase().email(),
    password: zod_1.z.string().min(1),
});
exports.profileSchema = zod_1.z.object({
    fullName: zod_1.z.string().trim().max(100).nullable().optional(),
    phone: zod_1.z.string().trim().max(30).nullable().optional(),
    address: zod_1.z.string().trim().max(1000).nullable().optional(),
});
exports.changePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1),
    newPassword: zod_1.z.string().min(6).max(100),
});
