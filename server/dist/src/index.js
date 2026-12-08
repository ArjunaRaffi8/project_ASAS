"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const auth_route_1 = __importDefault(require("./routes/auth/auth.route"));
const categories_route_1 = __importDefault(require("./routes/categories/categories.route"));
const products_route_1 = __importDefault(require("./routes/products/products.route"));
const cart_route_1 = __importDefault(require("./routes/cart/cart.route"));
const orders_route_1 = __importDefault(require("./routes/orders/orders.route"));
const payments_route_1 = __importDefault(require("./routes/payments/payments.route"));
const admin_route_1 = __importDefault(require("./routes/admin/admin.route"));
const error_middleware_1 = require("./middlewares/error.middleware");
const app = (0, express_1.default)();
const PORT = Number(process.env.PORT) || 3000;
app.disable("x-powered-by");
const allowedOrigin = process.env.CORS_ORIGIN || "*";
app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Accept, Content-Type, Authorization");
    if (allowedOrigin !== "*")
        res.setHeader("Vary", "Origin");
    if (req.method === "OPTIONS")
        return res.status(204).end();
    next();
});
app.use(express_1.default.json({ limit: "1mb" }));
app.use(express_1.default.urlencoded({ extended: true }));
app.get("/", (_req, res) => {
    res.json({
        success: true,
        message: "RUNSTORE REST API",
        data: {
            version: "v1",
            endpoints: {
                health: "/api/health",
                auth: "/api/auth",
                categories: "/api/categories",
                products: "/api/products",
                cart: "/api/cart",
                orders: "/api/orders",
                payments: "/api/payments",
                admin: "/api/admin",
            },
        },
    });
});
app.get("/api/health", (_req, res) => {
    res.json({
        success: true,
        message: "RUNSTORE API is running",
        data: { status: "ok", timestamp: new Date().toISOString() },
    });
});
app.use("/api/auth", auth_route_1.default);
app.use("/api/categories", categories_route_1.default);
app.use("/api/products", products_route_1.default);
app.use("/api/cart", cart_route_1.default);
app.use("/api/orders", orders_route_1.default);
app.use("/api/payments", payments_route_1.default);
app.use("/api/admin", admin_route_1.default);
app.use(error_middleware_1.notFoundHandler);
app.use(error_middleware_1.errorHandler);
app.listen(PORT, () => {
    console.log(`RUNSTORE server running on http://localhost:${PORT}`);
});
