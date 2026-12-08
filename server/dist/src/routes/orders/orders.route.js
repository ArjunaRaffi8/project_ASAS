"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const orders_controller_1 = __importDefault(require("../../controllers/orders/orders.controller"));
const auth_middleware_1 = require("../../middlewares/auth.middleware");
const validate_middleware_1 = require("../../middlewares/validate.middleware");
const catalog_validations_1 = require("../../validations/catalog.validations");
const order_validations_1 = require("../../validations/order.validations");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate);
router.post("/checkout", (0, validate_middleware_1.validate)(order_validations_1.checkoutSchema), orders_controller_1.default.checkout);
router.get("/", orders_controller_1.default.list);
router.get("/:id", (0, validate_middleware_1.validate)(catalog_validations_1.idParamSchema, "params"), orders_controller_1.default.detail);
router.post("/:id/cancel", (0, validate_middleware_1.validate)(catalog_validations_1.idParamSchema, "params"), orders_controller_1.default.cancel);
exports.default = router;
