import { Router } from "express";
import productsController from "../../controllers/products/products.controller";
import { authenticate, requireAdmin } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  createProductSchema,
  idParamSchema,
  productQuerySchema,
  slugParamSchema,
  updateProductSchema,
  updateStockSchema,
} from "../../validations/catalog.validations";

const router = Router();

router.get("/", validate(productQuerySchema, "query"), productsController.list);
router.get(
  "/admin/:id",
  authenticate,
  requireAdmin,
  validate(idParamSchema, "params"),
  productsController.adminDetail,
);
router.get("/:slug", validate(slugParamSchema, "params"), productsController.detail);

router.post("/", authenticate, requireAdmin, validate(createProductSchema), productsController.create);
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  validate(idParamSchema, "params"),
  validate(updateProductSchema),
  productsController.update,
);
router.patch(
  "/:id/stock",
  authenticate,
  requireAdmin,
  validate(idParamSchema, "params"),
  validate(updateStockSchema),
  productsController.updateStock,
);
router.delete(
  "/:id",
  authenticate,
  requireAdmin,
  validate(idParamSchema, "params"),
  productsController.remove,
);

export default router;
