"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = __importDefault(require("../../controllers/auth/auth.controller"));
const auth_middleware_1 = require("../../middlewares/auth.middleware");
const validate_middleware_1 = require("../../middlewares/validate.middleware");
const auth_validations_1 = require("../../validations/auth.validations");
const router = (0, express_1.Router)();
router.post("/register", (0, validate_middleware_1.validate)(auth_validations_1.registerSchema), auth_controller_1.default.register);
router.post("/login", (0, validate_middleware_1.validate)(auth_validations_1.loginSchema), auth_controller_1.default.login);
router.post("/logout", auth_controller_1.default.logout);
router.get("/profile", auth_middleware_1.authenticate, auth_controller_1.default.getProfile);
router.put("/profile", auth_middleware_1.authenticate, (0, validate_middleware_1.validate)(auth_validations_1.profileSchema), auth_controller_1.default.updateProfile);
router.put("/password", auth_middleware_1.authenticate, (0, validate_middleware_1.validate)(auth_validations_1.changePasswordSchema), auth_controller_1.default.changePassword);
exports.default = router;
