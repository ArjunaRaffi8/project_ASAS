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
exports.CartController = void 0;
const response_1 = require("../../utils/response");
const cart = __importStar(require("../../services/cart.service"));
class CartController {
    constructor() {
        this.get = async (req, res) => {
            return (0, response_1.sendSuccess)(res, await cart.getCartView(req.user.id), "Cart fetched");
        };
        this.add = async (req, res) => {
            const input = req.body;
            return (0, response_1.sendSuccess)(res, await cart.addItem(req.user.id, input), "Ditambahkan ke keranjang");
        };
        this.updateQuantity = async (req, res) => {
            const { id } = req.params;
            const { quantity } = req.body;
            return (0, response_1.sendSuccess)(res, await cart.updateQuantity(req.user.id, id, quantity), "Jumlah diperbarui");
        };
        this.select = async (req, res) => {
            const { id } = req.params;
            const { selected } = req.body;
            return (0, response_1.sendSuccess)(res, await cart.setSelected(req.user.id, id, selected), "Pilihan diperbarui");
        };
        this.remove = async (req, res) => {
            const { id } = req.params;
            return (0, response_1.sendSuccess)(res, await cart.removeItem(req.user.id, id), "Item dihapus");
        };
        this.clear = async (req, res) => {
            await cart.clearCart(req.user.id);
            return (0, response_1.sendSuccess)(res, await cart.getCartView(req.user.id), "Keranjang dikosongkan");
        };
    }
}
exports.CartController = CartController;
exports.default = new CartController();
