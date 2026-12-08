import { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import { paymentGateway } from "../../services/payment/gateway";
import { getPaymentByOrderNumber, processWebhook } from "../../services/order.service";
import { ApiError } from "../../utils/api-error";
import type { z } from "zod";
import type { WebhookInput } from "../../validations/order.validations";

export class PaymentsController {
  webhook = async (req: Request, res: Response) => {
    const payload = req.body as WebhookInput;
    const valid = paymentGateway.verifyWebhook(payload);
    const order = await processWebhook(payload, valid);
    return sendSuccess(res, order, "Webhook diproses");
  };

  byOrder = async (req: Request, res: Response) => {
    const orderNumber = String(req.params.orderNumber);
    if (!orderNumber) throw new ApiError(400, "Order number wajib diisi");
    return sendSuccess(res, await getPaymentByOrderNumber(orderNumber, req.user!.id), "Payment fetched");
  };
}

export default new PaymentsController();
