"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const products_controller_1 = __importDefault(require("../../controllers/products/products.controller"));
const auth_middleware_1 = require("../../middlewares/auth.middleware");
const validate_middleware_1 = require("../../middlewares/validate.middleware");
const catalog_validations_1 = require("../../validations/catalog.validations");
const router = (0, express_1.Router)();
router.get("/", (0, validate_middleware_1.validate)(catalog_validations_1.productQuerySchema, "query"), products_controller_1.default.list);
router.get("/admin/:id", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(catalog_validations_1.idParamSchema, "params"), products_controller_1.default.adminDetail);
router.get("/:slug", (0, validate_middleware_1.validate)(catalog_validations_1.slugParamSchema, "params"), products_controller_1.default.detail);
router.post("/", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(catalog_validations_1.createProductSchema), products_controller_1.default.create);
router.put("/:id", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(catalog_validations_1.idParamSchema, "params"), (0, validate_middleware_1.validate)(catalog_validations_1.updateProductSchema), products_controller_1.default.update);
router.patch("/:id/stock", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(catalog_validations_1.idParamSchema, "params"), (0, validate_middleware_1.validate)(catalog_validations_1.updateStockSchema), products_controller_1.default.updateStock);
router.delete("/:id", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(catalog_validations_1.idParamSchema, "params"), products_controller_1.default.remove);
exports.default = router;
