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
exports.CategoriesController = void 0;
const response_1 = require("../../utils/response");
const api_error_1 = require("../../utils/api-error");
const catalog = __importStar(require("../../services/catalog.service"));
class CategoriesController {
    constructor() {
        this.list = async (req, res) => {
            const query = req.query;
            return (0, response_1.sendSuccess)(res, await catalog.listCategories(query.includeInactive), "Categories fetched");
        };
        this.detail = async (req, res) => {
            const { slug } = req.params;
            const category = await catalog.getCategoryBySlug(slug);
            if (!category)
                throw new api_error_1.ApiError(404, "Kategori tidak ditemukan");
            return (0, response_1.sendSuccess)(res, category, "Category fetched");
        };
        this.create = async (req, res) => {
            const input = req.body;
            const category = await catalog.createCategory(input);
            return (0, response_1.sendSuccess)(res, category, "Kategori dibuat", 201);
        };
        this.update = async (req, res) => {
            const { id } = req.params;
            const input = req.body;
            if (!(await catalog.getCategoryById(id)))
                throw new api_error_1.ApiError(404, "Kategori tidak ditemukan");
            return (0, response_1.sendSuccess)(res, await catalog.updateCategory(id, input), "Kategori diperbarui");
        };
        this.remove = async (req, res) => {
            const { id } = req.params;
            if (!(await catalog.getCategoryById(id)))
                throw new api_error_1.ApiError(404, "Kategori tidak ditemukan");
            return (0, response_1.sendSuccess)(res, await catalog.setCategoryActive(id, false), "Kategori dinonaktifkan");
        };
    }
}
exports.CategoriesController = CategoriesController;
exports.default = new CategoriesController();
