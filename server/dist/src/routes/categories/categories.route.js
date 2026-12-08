"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const categories_controller_1 = __importDefault(require("../../controllers/categories/categories.controller"));
const auth_middleware_1 = require("../../middlewares/auth.middleware");
const validate_middleware_1 = require("../../middlewares/validate.middleware");
const catalog_validations_1 = require("../../validations/catalog.validations");
const router = (0, express_1.Router)();
router.get("/", (0, validate_middleware_1.validate)(catalog_validations_1.categoryQuerySchema, "query"), categories_controller_1.default.list);
router.get("/:slug", (0, validate_middleware_1.validate)(catalog_validations_1.slugParamSchema, "params"), categories_controller_1.default.detail);
router.post("/", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(catalog_validations_1.createCategorySchema), categories_controller_1.default.create);
router.put("/:id", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(catalog_validations_1.idParamSchema, "params"), (0, validate_middleware_1.validate)(catalog_validations_1.updateCategorySchema), categories_controller_1.default.update);
router.delete("/:id", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(catalog_validations_1.idParamSchema, "params"), categories_controller_1.default.remove);
exports.default = router;
