import { Router } from "express";
import authController from "../../controllers/auth/auth.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  changePasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
} from "../../validations/auth.validations";

const router = Router();

router.post("/register", validate(registerSchema), authController.register);
router.post("/login", validate(loginSchema), authController.login);
router.post("/logout", authController.logout);

router.get("/profile", authenticate, authController.getProfile);
router.put("/profile", authenticate, validate(profileSchema), authController.updateProfile);
router.put("/password", authenticate, validate(changePasswordSchema), authController.changePassword);

export default router;
