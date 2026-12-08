import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db } from "../config/db";
import { usersTable } from "../config/schema";
import { ApiError } from "../utils/api-error";
import { asyncHandler } from "../utils/async-handler";

export type AuthUser = {
  id: number;
  username: string;
  email: string;
  role: "user" | "admin";
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;

  if (!token) throw new ApiError(401, "Authentication token is required");

  const secret = process.env.JWT_SECRET;
  if (!secret) throw new ApiError(500, "JWT secret is not configured");

  let payload: JwtPayload;
  try {
    payload = jwt.verify(token, secret) as JwtPayload;
  } catch {
    throw new ApiError(401, "Invalid or expired token");
  }

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, Number(payload.id)),
    columns: {
      id: true,
      username: true,
      email: true,
      role: true,
    },
  });

  if (!user) throw new ApiError(401, "User not found");

  req.user = user;
  next();
});

export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) return next(new ApiError(401, "Authentication token is required"));
  if (req.user.role !== "admin") return next(new ApiError(403, "Admin access required"));
  next();
};
