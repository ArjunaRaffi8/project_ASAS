import { Request, Response } from "express";
import * as orders from "../../services/order.service";
import { sendSuccess } from "../../utils/response";
import type { z } from "zod";
import type { idParamSchema } from "../../validations/catalog.validations";
import type { orderStatusSchema } from "../../validations/order.validations";

export class AdminController {
  dashboard = async (_req: Request, res: Response) => {
    return sendSuccess(res, await orders.getDashboardStats(), "Dashboard stats fetched");
  };

  lowStock = async (_req: Request, res: Response) => {
    return sendSuccess(res, await orders.getLowStockProducts(), "Low stock products fetched");
  };

  recent = async (_req: Request, res: Response) => {
    return sendSuccess(res, await orders.getRecentOrders(), "Recent orders fetched");
  };

  listOrders = async (_req: Request, res: Response) => {
    return sendSuccess(res, await orders.listOrders(), "All orders fetched");
  };

  updateOrderStatus = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    const input = req.body as z.infer<typeof orderStatusSchema>;
    return sendSuccess(res, await orders.updateOrderStatus(id, input), "Status pesanan diperbarui");
  };
}

export default new AdminController();
