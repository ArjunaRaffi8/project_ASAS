﻿import { Router } from "express";
import postsController from "../../controllers/posts/posts.controller";
import { authenticate, requireAdmin } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  createPostSchema,
  idParamSchema,
  postQuerySchema,
  slugParamSchema,
  updatePostSchema,
} from "../../validations/post.validations";

const router = Router();

router.get("/", validate(postQuerySchema, "query"), postsController.list);
router.get("/:slug", validate(slugParamSchema, "params"), postsController.detail);

router.post("/", authenticate, requireAdmin, validate(createPostSchema), postsController.create);
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  validate(idParamSchema, "params"),
  validate(updatePostSchema),
  postsController.update,
);
router.delete(
  "/:id",
  authenticate,
  requireAdmin,
  validate(idParamSchema, "params"),
  postsController.remove,
);

export default router;