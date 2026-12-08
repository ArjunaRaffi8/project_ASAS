"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = void 0;
const api_error_1 = require("../utils/api-error");
const validate = (schema, target = "body") => (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
        return next(new api_error_1.ApiError(400, "Validation failed", result.error.flatten()));
    }
    Object.defineProperty(req, target, {
        value: result.data,
        writable: true,
        configurable: true,
    });
    next();
};
exports.validate = validate;
