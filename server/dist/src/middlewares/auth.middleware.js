"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const drizzle_orm_1 = require("drizzle-orm");
const db_1 = require("../config/db");
const schema_1 = require("../config/schema");
const api_error_1 = require("../utils/api-error");
const async_handler_1 = require("../utils/async-handler");
exports.authenticate = (0, async_handler_1.asyncHandler)(async (req, _res, next) => {
    const authorization = req.headers.authorization;
    const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
    if (!token)
        throw new api_error_1.ApiError(401, "Authentication token is required");
    const secret = process.env.JWT_SECRET;
    if (!secret)
        throw new api_error_1.ApiError(500, "JWT secret is not configured");
    let payload;
    try {
        payload = jsonwebtoken_1.default.verify(token, secret);
    }
    catch {
        throw new api_error_1.ApiError(401, "Invalid or expired token");
    }
    const user = await db_1.db.query.usersTable.findFirst({
        where: (0, drizzle_orm_1.eq)(schema_1.usersTable.id, Number(payload.id)),
        columns: {
            id: true,
            username: true,
            email: true,
            role: true,
        },
    });
    if (!user)
        throw new api_error_1.ApiError(401, "User not found");
    req.user = user;
    next();
});
const requireAdmin = (req, _res, next) => {
    if (!req.user)
        return next(new api_error_1.ApiError(401, "Authentication token is required"));
    if (req.user.role !== "admin")
        return next(new api_error_1.ApiError(403, "Admin access required"));
    next();
};
exports.requireAdmin = requireAdmin;
