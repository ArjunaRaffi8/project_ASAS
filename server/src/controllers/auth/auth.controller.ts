import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db } from "../../config/db";
import { usersTable } from "../../config/schema";
import {
  changePasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
} from "../../validations/auth.validations";
import { ApiError } from "../../utils/api-error";
import { sendSuccess } from "../../utils/response";

const generateToken = (user: { id: number; role: "user" | "admin" }) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new ApiError(500, "JWT secret is not configured");

  return jwt.sign({ id: user.id, role: user.role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  } as SignOptions);
};

const publicUser = (user: typeof usersTable.$inferSelect) => ({
  id: user.id,
  username: user.username,
  email: user.email,
  fullName: user.fullName,
  phone: user.phone,
  address: user.address,
  role: user.role,
});

export class AuthController {
  register = async (req: Request, res: Response) => {
    const { username, email, password } = registerSchema.parse(req.body);

    const existingEmail = await db.query.usersTable.findFirst({
      where: eq(usersTable.email, email),
    });

    if (existingEmail) throw new ApiError(409, "Email sudah terdaftar");

    const hashedPassword = await bcrypt.hash(password, 10);
    const [inserted] = await db
      .insert(usersTable)
      .values({ username, email, password: hashedPassword })
      .$returningId();

    const newUser = await db.query.usersTable.findFirst({
      where: eq(usersTable.id, inserted.id),
    });

    if (!newUser) throw new ApiError(500, "Gagal membuat akun");

    return sendSuccess(
      res,
      { user: publicUser(newUser), token: generateToken(newUser) },
      "Register successful",
      201,
    );
  };

  login = async (req: Request, res: Response) => {
    const { email, password } = loginSchema.parse(req.body);

    const user = await db.query.usersTable.findFirst({
      where: eq(usersTable.email, email),
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new ApiError(401, "Email atau password salah");
    }

    return sendSuccess(res, { user: publicUser(user), token: generateToken(user) }, "Login successful");
  };

  logout = async (_req: Request, res: Response) => {
    return sendSuccess(res, { clearToken: true }, "Logout successful");
  };

  getProfile = async (req: Request, res: Response) => {
    const user = await db.query.usersTable.findFirst({
      where: eq(usersTable.id, req.user!.id),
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

    if (!user) throw new ApiError(404, "User tidak ditemukan");
    return sendSuccess(res, user, "Profile fetched");
  };

  updateProfile = async (req: Request, res: Response) => {
    const data = profileSchema.parse(req.body);
    if (Object.keys(data).length === 0) throw new ApiError(400, "Tidak ada data yang diperbarui");

    await db.update(usersTable).set(data).where(eq(usersTable.id, req.user!.id));

    const user = await db.query.usersTable.findFirst({
      where: eq(usersTable.id, req.user!.id),
    });

    return sendSuccess(res, user ? publicUser(user) : null, "Profile berhasil diperbarui");
  };

  changePassword = async (req: Request, res: Response) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

    const user = await db.query.usersTable.findFirst({
      where: eq(usersTable.id, req.user!.id),
    });

    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      throw new ApiError(400, "Password lama tidak sesuai");
    }

    await db
      .update(usersTable)
      .set({ password: await bcrypt.hash(newPassword, 10) })
      .where(eq(usersTable.id, user.id));

    return sendSuccess(res, null, "Password berhasil diperbarui");
  };
}

export default new AuthController();
