import { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as orders from "../../services/order.service";
import type { z } from "zod";
import type { checkoutSchema } from "../../validations/order.validations";
import type { idParamSchema } from "../../validations/catalog.validations";

export class OrdersController {
  checkout = async (req: Request, res: Response) => {
    const input = req.body as z.infer<typeof checkoutSchema>;
    return sendSuccess(res, await orders.createOrder(req.user!.id, input), "Pesanan berhasil dibuat", 201);
  };

  list = async (req: Request, res: Response) => {
    return sendSuccess(res, await orders.listOrders(req.user!.id), "Orders fetched");
  };

  detail = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    return sendSuccess(res, await orders.getOrderView(id, req.user!.id), "Order fetched");
  };

  cancel = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    return sendSuccess(res, await orders.cancelOrder(id, req.user!.id), "Pesanan dibatalkan");
  };

}

export default new OrdersController();
