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
exports.ProductsController = void 0;
const response_1 = require("../../utils/response");
const api_error_1 = require("../../utils/api-error");
const catalog = __importStar(require("../../services/catalog.service"));
class ProductsController {
    constructor() {
        this.list = async (req, res) => {
            const query = req.query;
            return (0, response_1.sendSuccess)(res, await catalog.listProducts(query), "Products fetched");
        };
        this.detail = async (req, res) => {
            const { slug } = req.params;
            const product = await catalog.getProductBySlug(slug, false);
            if (!product)
                throw new api_error_1.ApiError(404, "Produk tidak ditemukan");
            return (0, response_1.sendSuccess)(res, product, "Product fetched");
        };
        this.create = async (req, res) => {
            const input = req.body;
            if (!(await catalog.getCategoryById(input.categoryId))) {
                throw new api_error_1.ApiError(400, "Kategori tidak ditemukan");
            }
            return (0, response_1.sendSuccess)(res, await catalog.createProduct(input), "Produk dibuat", 201);
        };
        this.update = async (req, res) => {
            const { id } = req.params;
            const input = req.body;
            if (!(await catalog.getProductById(id)))
                throw new api_error_1.ApiError(404, "Produk tidak ditemukan");
            if (input.categoryId !== undefined && !(await catalog.getCategoryById(input.categoryId))) {
                throw new api_error_1.ApiError(400, "Kategori tidak ditemukan");
            }
            return (0, response_1.sendSuccess)(res, await catalog.updateProduct(id, input), "Produk diperbarui");
        };
        this.updateStock = async (req, res) => {
            const { id } = req.params;
            const { stock } = req.body;
            if (!(await catalog.getProductById(id)))
                throw new api_error_1.ApiError(404, "Produk tidak ditemukan");
            return (0, response_1.sendSuccess)(res, await catalog.updateStock(id, stock), "Stok diperbarui");
        };
        this.remove = async (req, res) => {
            const { id } = req.params;
            if (!(await catalog.getProductById(id)))
                throw new api_error_1.ApiError(404, "Produk tidak ditemukan");
            return (0, response_1.sendSuccess)(res, await catalog.setProductActive(id, false), "Produk dinonaktifkan");
        };
        this.adminDetail = async (req, res) => {
            const { id } = req.params;
            const product = await catalog.getProductById(id);
            if (!product)
                throw new api_error_1.ApiError(404, "Produk tidak ditemukan");
            return (0, response_1.sendSuccess)(res, product, "Product fetched");
        };
    }
}
exports.ProductsController = ProductsController;
exports.default = new ProductsController();
