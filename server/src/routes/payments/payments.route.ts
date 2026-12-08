import { Router } from "express";
import paymentsController from "../../controllers/payments/payments.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { webhookSchema } from "../../validations/order.validations";

const router = Router();

router.post("/webhook", validate(webhookSchema), paymentsController.webhook);
router.get("/order/:orderNumber", authenticate, paymentsController.byOrder);

export default router;
