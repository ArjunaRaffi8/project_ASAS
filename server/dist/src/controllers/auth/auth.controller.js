"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const drizzle_orm_1 = require("drizzle-orm");
const db_1 = require("../../config/db");
const schema_1 = require("../../config/schema");
const auth_validations_1 = require("../../validations/auth.validations");
const api_error_1 = require("../../utils/api-error");
const response_1 = require("../../utils/response");
const generateToken = (user) => {
    const secret = process.env.JWT_SECRET;
    if (!secret)
        throw new api_error_1.ApiError(500, "JWT secret is not configured");
    return jsonwebtoken_1.default.sign({ id: user.id, role: user.role }, secret, {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });
};
const publicUser = (user) => ({
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    address: user.address,
    role: user.role,
});
class AuthController {
    constructor() {
        this.register = async (req, res) => {
            const { username, email, password } = auth_validations_1.registerSchema.parse(req.body);
            const existingEmail = await db_1.db.query.usersTable.findFirst({
                where: (0, drizzle_orm_1.eq)(schema_1.usersTable.email, email),
            });
            if (existingEmail)
                throw new api_error_1.ApiError(409, "Email sudah terdaftar");
            const hashedPassword = await bcryptjs_1.default.hash(password, 10);
            const [inserted] = await db_1.db
                .insert(schema_1.usersTable)
                .values({ username, email, password: hashedPassword })
                .$returningId();
            const newUser = await db_1.db.query.usersTable.findFirst({
                where: (0, drizzle_orm_1.eq)(schema_1.usersTable.id, inserted.id),
            });
            if (!newUser)
                throw new api_error_1.ApiError(500, "Gagal membuat akun");
            return (0, response_1.sendSuccess)(res, { user: publicUser(newUser), token: generateToken(newUser) }, "Register successful", 201);
        };
        this.login = async (req, res) => {
            const { email, password } = auth_validations_1.loginSchema.parse(req.body);
            const user = await db_1.db.query.usersTable.findFirst({
                where: (0, drizzle_orm_1.eq)(schema_1.usersTable.email, email),
            });
            if (!user || !(await bcryptjs_1.default.compare(password, user.password))) {
                throw new api_error_1.ApiError(401, "Email atau password salah");
            }
            return (0, response_1.sendSuccess)(res, { user: publicUser(user), token: generateToken(user) }, "Login successful");
        };
        this.logout = async (_req, res) => {
            return (0, response_1.sendSuccess)(res, { clearToken: true }, "Logout successful");
        };
        this.getProfile = async (req, res) => {
            const user = await db_1.db.query.usersTable.findFirst({
                where: (0, drizzle_orm_1.eq)(schema_1.usersTable.id, req.user.id),
                columns: {
                    id: true,
                    username: true,
                    email: true,
                    fullName: true,
                    phone: true,
                    address: true,
                    role: true,
                    createdAt: true,
                },
            });
            if (!user)
                throw new api_error_1.ApiError(404, "User tidak ditemukan");
            return (0, response_1.sendSuccess)(res, user, "Profile fetched");
        };
        this.updateProfile = async (req, res) => {
            const data = auth_validations_1.profileSchema.parse(req.body);
            if (Object.keys(data).length === 0)
                throw new api_error_1.ApiError(400, "Tidak ada data yang diperbarui");
            await db_1.db.update(schema_1.usersTable).set(data).where((0, drizzle_orm_1.eq)(schema_1.usersTable.id, req.user.id));
            const user = await db_1.db.query.usersTable.findFirst({
                where: (0, drizzle_orm_1.eq)(schema_1.usersTable.id, req.user.id),
            });
            return (0, response_1.sendSuccess)(res, user ? publicUser(user) : null, "Profile berhasil diperbarui");
        };
        this.changePassword = async (req, res) => {
            const { currentPassword, newPassword } = auth_validations_1.changePasswordSchema.parse(req.body);
            const user = await db_1.db.query.usersTable.findFirst({
                where: (0, drizzle_orm_1.eq)(schema_1.usersTable.id, req.user.id),
            });
            if (!user || !(await bcryptjs_1.default.compare(currentPassword, user.password))) {
                throw new api_error_1.ApiError(400, "Password lama tidak sesuai");
            }
            await db_1.db
                .update(schema_1.usersTable)
                .set({ password: await bcryptjs_1.default.hash(newPassword, 10) })
                .where((0, drizzle_orm_1.eq)(schema_1.usersTable.id, user.id));
            return (0, response_1.sendSuccess)(res, null, "Password berhasil diperbarui");
        };
    }
}
exports.AuthController = AuthController;
exports.default = new AuthController();
