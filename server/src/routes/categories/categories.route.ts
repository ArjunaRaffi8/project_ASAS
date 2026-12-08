import { Router } from "express";
import categoriesController from "../../controllers/categories/categories.controller";
import { authenticate, requireAdmin } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  categoryQuerySchema,
  createCategorySchema,
  idParamSchema,
  slugParamSchema,
  updateCategorySchema,
} from "../../validations/catalog.validations";

const router = Router();

router.get("/", validate(categoryQuerySchema, "query"), categoriesController.list);
router.get("/:slug", validate(slugParamSchema, "params"), categoriesController.detail);

router.post("/", authenticate, requireAdmin, validate(createCategorySchema), categoriesController.create);
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  validate(idParamSchema, "params"),
  validate(updateCategorySchema),
  categoriesController.update,
);
router.delete(
  "/:id",
  authenticate,
  requireAdmin,
  validate(idParamSchema, "params"),
  categoriesController.remove,
);

export default router;
