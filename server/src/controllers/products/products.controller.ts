import { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import { ApiError } from "../../utils/api-error";
import * as catalog from "../../services/catalog.service";
import type { z } from "zod";
import type {
  createProductSchema,
  idParamSchema,
  productQuerySchema,
  slugParamSchema,
  updateProductSchema,
  updateStockSchema,
} from "../../validations/catalog.validations";

export class ProductsController {
  list = async (req: Request, res: Response) => {
    const query = req.query as unknown as z.infer<typeof productQuerySchema>;
    return sendSuccess(res, await catalog.listProducts(query), "Products fetched");
  };

  detail = async (req: Request, res: Response) => {
    const { slug } = req.params as unknown as z.infer<typeof slugParamSchema>;
    const product = await catalog.getProductBySlug(slug, false);
    if (!product) throw new ApiError(404, "Produk tidak ditemukan");
    return sendSuccess(res, product, "Product fetched");
  };

  create = async (req: Request, res: Response) => {
    const input = req.body as z.infer<typeof createProductSchema>;
    if (!(await catalog.getCategoryById(input.categoryId))) {
      throw new ApiError(400, "Kategori tidak ditemukan");
    }
    return sendSuccess(res, await catalog.createProduct(input), "Produk dibuat", 201);
  };

  update = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    const input = req.body as z.infer<typeof updateProductSchema>;
    if (!(await catalog.getProductById(id))) throw new ApiError(404, "Produk tidak ditemukan");
    if (input.categoryId !== undefined && !(await catalog.getCategoryById(input.categoryId))) {
      throw new ApiError(400, "Kategori tidak ditemukan");
    }
    return sendSuccess(res, await catalog.updateProduct(id, input), "Produk diperbarui");
  };

  updateStock = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    const { stock } = req.body as z.infer<typeof updateStockSchema>;
    if (!(await catalog.getProductById(id))) throw new ApiError(404, "Produk tidak ditemukan");
    return sendSuccess(res, await catalog.updateStock(id, stock), "Stok diperbarui");
  };

  remove = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    if (!(await catalog.getProductById(id))) throw new ApiError(404, "Produk tidak ditemukan");
    return sendSuccess(res, await catalog.setProductActive(id, false), "Produk dinonaktifkan");
  };

  adminDetail = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    const product = await catalog.getProductById(id);
    if (!product) throw new ApiError(404, "Produk tidak ditemukan");
    return sendSuccess(res, product, "Product fetched");
  };
}

export default new ProductsController();
