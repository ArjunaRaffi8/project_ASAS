import "dotenv/config";
import express from "express";
import authRoutes from "./routes/auth/auth.route";
import categoryRoutes from "./routes/categories/categories.route";
import productRoutes from "./routes/products/products.route";
import cartRoutes from "./routes/cart/cart.route";
import orderRoutes from "./routes/orders/orders.route";
import paymentRoutes from "./routes/payments/payments.route";
import adminRoutes from "./routes/admin/admin.route";
import postRoutes from "./routes/posts/posts.route";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable("x-powered-by");

const allowedOrigin = process.env.CORS_ORIGIN || "*";
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Accept, Content-Type, Authorization",
  );
  if (allowedOrigin !== "*") res.setHeader("Vary", "Origin");
  if (req.method === "OPTIONS") return res.status(204).end();
  next();
});

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "RUNSTORE REST API",
    data: { health: "/api/health", docs: "/api" },
  });
});

app.get("/api", (_req, res) => {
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
        posts: "/api/posts",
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

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`RUNSTORE server running on http://localhost:${PORT}`);
});
