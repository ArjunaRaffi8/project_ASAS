import { Router } from "express";
import adminController from "../../controllers/admin/admin.controller";
import { authenticate, requireAdmin } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { idParamSchema } from "../../validations/catalog.validations";
import { orderStatusSchema } from "../../validations/order.validations";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/stats", adminController.dashboard);
router.get("/low-stock", adminController.lowStock);
router.get("/recent-orders", adminController.recent);
router.get("/orders", adminController.listOrders);
router.patch(
  "/orders/:id/status",
  validate(idParamSchema, "params"),
  validate(orderStatusSchema),
  adminController.updateOrderStatus,
);

export default router;
