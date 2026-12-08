"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const admin_controller_1 = __importDefault(require("../../controllers/admin/admin.controller"));
const auth_middleware_1 = require("../../middlewares/auth.middleware");
const validate_middleware_1 = require("../../middlewares/validate.middleware");
const catalog_validations_1 = require("../../validations/catalog.validations");
const order_validations_1 = require("../../validations/order.validations");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate, auth_middleware_1.requireAdmin);
router.get("/stats", admin_controller_1.default.dashboard);
router.get("/low-stock", admin_controller_1.default.lowStock);
router.get("/recent-orders", admin_controller_1.default.recent);
router.get("/orders", admin_controller_1.default.listOrders);
router.patch("/orders/:id/status", (0, validate_middleware_1.validate)(catalog_validations_1.idParamSchema, "params"), (0, validate_middleware_1.validate)(order_validations_1.orderStatusSchema), admin_controller_1.default.updateOrderStatus);
exports.default = router;
