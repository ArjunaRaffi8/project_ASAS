"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendError = exports.sendSuccess = void 0;
const sendSuccess = (res, data = null, message = "Success", statusCode = 200) => res.status(statusCode).json({ success: true, message, data });
exports.sendSuccess = sendSuccess;
const sendError = (res, message, statusCode, details) => res.status(statusCode).json({ success: false, message, ...(details ? { details } : {}) });
exports.sendError = sendError;
