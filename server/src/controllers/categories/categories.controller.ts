import { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import { ApiError } from "../../utils/api-error";
import * as catalog from "../../services/catalog.service";
import type { z } from "zod";
import type {
  categoryQuerySchema,
  createCategorySchema,
  slugParamSchema,
  idParamSchema,
  updateCategorySchema,
} from "../../validations/catalog.validations";

export class CategoriesController {
  list = async (req: Request, res: Response) => {
    const query = req.query as unknown as z.infer<typeof categoryQuerySchema>;
    return sendSuccess(res, await catalog.listCategories(query.includeInactive), "Categories fetched");
  };

  detail = async (req: Request, res: Response) => {
    const { slug } = req.params as unknown as z.infer<typeof slugParamSchema>;
    const category = await catalog.getCategoryBySlug(slug);
    if (!category) throw new ApiError(404, "Kategori tidak ditemukan");
    return sendSuccess(res, category, "Category fetched");
  };

  create = async (req: Request, res: Response) => {
    const input = req.body as z.infer<typeof createCategorySchema>;
    const category = await catalog.createCategory(input);
    return sendSuccess(res, category, "Kategori dibuat", 201);
  };

  update = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    const input = req.body as z.infer<typeof updateCategorySchema>;
    if (!(await catalog.getCategoryById(id))) throw new ApiError(404, "Kategori tidak ditemukan");
    return sendSuccess(res, await catalog.updateCategory(id, input), "Kategori diperbarui");
  };

  remove = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    if (!(await catalog.getCategoryById(id))) throw new ApiError(404, "Kategori tidak ditemukan");
    return sendSuccess(res, await catalog.setCategoryActive(id, false), "Kategori dinonaktifkan");
  };
}

export default new CategoriesController();
