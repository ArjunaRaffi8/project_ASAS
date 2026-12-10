"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const posts_controller_1 = __importDefault(require("../../controllers/posts/posts.controller"));
const auth_middleware_1 = require("../../middlewares/auth.middleware");
const validate_middleware_1 = require("../../middlewares/validate.middleware");
const post_validations_1 = require("../../validations/post.validations");
const router = (0, express_1.Router)();
router.get("/", (0, validate_middleware_1.validate)(post_validations_1.postQuerySchema, "query"), posts_controller_1.default.list);
router.get("/:slug", (0, validate_middleware_1.validate)(post_validations_1.slugParamSchema, "params"), posts_controller_1.default.detail);
router.post("/", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(post_validations_1.createPostSchema), posts_controller_1.default.create);
router.put("/:id", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(post_validations_1.idParamSchema, "params"), (0, validate_middleware_1.validate)(post_validations_1.updatePostSchema), posts_controller_1.default.update);
router.delete("/:id", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, (0, validate_middleware_1.validate)(post_validations_1.idParamSchema, "params"), posts_controller_1.default.remove);
exports.default = router;
