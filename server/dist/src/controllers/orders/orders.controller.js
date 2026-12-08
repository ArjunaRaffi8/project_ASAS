"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrdersController = void 0;
const response_1 = require("../../utils/response");
const orders = __importStar(require("../../services/order.service"));
class OrdersController {
    constructor() {
        this.checkout = async (req, res) => {
            const input = req.body;
            return (0, response_1.sendSuccess)(res, await orders.createOrder(req.user.id, input), "Pesanan berhasil dibuat", 201);
        };
        this.list = async (req, res) => {
            return (0, response_1.sendSuccess)(res, await orders.listOrders(req.user.id), "Orders fetched");
        };
        this.detail = async (req, res) => {
            const { id } = req.params;
            return (0, response_1.sendSuccess)(res, await orders.getOrderView(id, req.user.id), "Order fetched");
        };
        this.cancel = async (req, res) => {
            const { id } = req.params;
            return (0, response_1.sendSuccess)(res, await orders.cancelOrder(id, req.user.id), "Pesanan dibatalkan");
        };
    }
}
exports.OrdersController = OrdersController;
exports.default = new OrdersController();
