"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsController = void 0;
const response_1 = require("../../utils/response");
const gateway_1 = require("../../services/payment/gateway");
const order_service_1 = require("../../services/order.service");
const api_error_1 = require("../../utils/api-error");
class PaymentsController {
    constructor() {
        this.webhook = async (req, res) => {
            const payload = req.body;
            const valid = gateway_1.paymentGateway.verifyWebhook(payload);
            const order = await (0, order_service_1.processWebhook)(payload, valid);
            return (0, response_1.sendSuccess)(res, order, "Webhook diproses");
        };
        this.byOrder = async (req, res) => {
            const orderNumber = String(req.params.orderNumber);
            if (!orderNumber)
                throw new api_error_1.ApiError(400, "Order number wajib diisi");
            return (0, response_1.sendSuccess)(res, await (0, order_service_1.getPaymentByOrderNumber)(orderNumber, req.user.id), "Payment fetched");
        };
    }
}
exports.PaymentsController = PaymentsController;
exports.default = new PaymentsController();
