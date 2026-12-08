"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const payments_controller_1 = __importDefault(require("../../controllers/payments/payments.controller"));
const auth_middleware_1 = require("../../middlewares/auth.middleware");
const validate_middleware_1 = require("../../middlewares/validate.middleware");
const order_validations_1 = require("../../validations/order.validations");
const router = (0, express_1.Router)();
router.post("/webhook", (0, validate_middleware_1.validate)(order_validations_1.webhookSchema), payments_controller_1.default.webhook);
router.get("/order/:orderNumber", auth_middleware_1.authenticate, payments_controller_1.default.byOrder);
exports.default = router;
