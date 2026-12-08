import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";
import { ApiError } from "../utils/api-error";

type ValidationTarget = "body" | "query" | "params";

export const validate =
  (schema: ZodType, target: ValidationTarget = "body") =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      return next(new ApiError(400, "Validation failed", result.error.flatten()));
    }

    Object.defineProperty(req, target, {
      value: result.data,
      writable: true,
      configurable: true,
    });
    next();
  };
