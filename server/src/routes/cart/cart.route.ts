import { Router } from "express";
import cartController from "../../controllers/cart/cart.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  addCartItemSchema,
  selectCartItemSchema,
  updateCartItemSchema,
} from "../../validations/cart.validations";
import { idParamSchema } from "../../validations/catalog.validations";

const router = Router();

router.use(authenticate);

router.get("/", cartController.get);
router.post("/", validate(addCartItemSchema), cartController.add);
router.delete("/", cartController.clear);
router.put(
  "/:id",
  validate(idParamSchema, "params"),
  validate(updateCartItemSchema),
  cartController.updateQuantity,
);
router.patch(
  "/:id/select",
  validate(idParamSchema, "params"),
  validate(selectCartItemSchema),
  cartController.select,
);
router.delete("/:id", validate(idParamSchema, "params"), cartController.remove);

export default router;
