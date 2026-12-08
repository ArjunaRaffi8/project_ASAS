import { Router } from "express";
import ordersController from "../../controllers/orders/orders.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { idParamSchema } from "../../validations/catalog.validations";
import { checkoutSchema } from "../../validations/order.validations";

const router = Router();

router.use(authenticate);

router.post("/checkout", validate(checkoutSchema), ordersController.checkout);
router.get("/", ordersController.list);
router.get("/:id", validate(idParamSchema, "params"), ordersController.detail);
router.post("/:id/cancel", validate(idParamSchema, "params"), ordersController.cancel);

export default router;
