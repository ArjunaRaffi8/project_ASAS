"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentsTable = exports.orderItemsTable = exports.ordersTable = exports.cartItemsTable = exports.cartsTable = exports.productsTable = exports.categoriesTable = exports.commentsTable = exports.postsTable = exports.usersTable = exports.PAYMENT_PROVIDERS = exports.PAYMENT_STATUS = exports.ORDER_STATUS = exports.PRODUCT_BADGES = exports.POST_STATUS = exports.USER_ROLES = void 0;
const mysql_core_1 = require("drizzle-orm/mysql-core");
exports.USER_ROLES = ["user", "admin"];
exports.POST_STATUS = ["delete", "published"];
exports.PRODUCT_BADGES = ["new", "best", "sale"];
exports.ORDER_STATUS = ["pending", "processing", "shipped", "completed", "cancelled"];
exports.PAYMENT_STATUS = ["pending", "success", "expired", "failed", "refunded"];
exports.PAYMENT_PROVIDERS = ["midtrans"];
exports.usersTable = (0, mysql_core_1.mysqlTable)("users", {
    id: (0, mysql_core_1.int)("id").autoincrement().primaryKey(),
    username: (0, mysql_core_1.varchar)("username", { length: 50 }).notNull(),
    email: (0, mysql_core_1.varchar)("email", { length: 100 }).notNull().unique(),
    password: (0, mysql_core_1.varchar)("password", { length: 255 }).notNull(),
    fullName: (0, mysql_core_1.varchar)("full_name", { length: 100 }),
    phone: (0, mysql_core_1.varchar)("phone", { length: 30 }),
    address: (0, mysql_core_1.text)("address"),
    role: (0, mysql_core_1.mysqlEnum)("role", exports.USER_ROLES).notNull().default("user"),
    createdAt: (0, mysql_core_1.timestamp)("created_at").defaultNow(),
    updatedAt: (0, mysql_core_1.timestamp)("updated_at").defaultNow().onUpdateNow(),
});
exports.postsTable = (0, mysql_core_1.mysqlTable)("posts", {
    id: (0, mysql_core_1.int)("id").autoincrement().primaryKey(),
    userId: (0, mysql_core_1.int)("user_id").notNull().references(() => exports.usersTable.id, { onDelete: "cascade" }),
    title: (0, mysql_core_1.varchar)("title", { length: 255 }).notNull(),
    slug: (0, mysql_core_1.varchar)("slug", { length: 255 }).notNull().unique(),
    content: (0, mysql_core_1.text)("content").notNull(),
    imageUrl: (0, mysql_core_1.text)("image_url"),
    imagePublicId: (0, mysql_core_1.varchar)("image_public_id", { length: 255 }),
    status: (0, mysql_core_1.mysqlEnum)("status", exports.POST_STATUS).notNull().default("published"),
    createdAt: (0, mysql_core_1.timestamp)("created_at").defaultNow(),
    updatedAt: (0, mysql_core_1.timestamp)("updated_at").defaultNow().onUpdateNow(),
}, (table) => [(0, mysql_core_1.index)("posts_status_created_idx").on(table.status, table.createdAt)]);
exports.commentsTable = (0, mysql_core_1.mysqlTable)("comments", {
    id: (0, mysql_core_1.int)("id").autoincrement().primaryKey(),
    postId: (0, mysql_core_1.int)("post_id").notNull().references(() => exports.postsTable.id, { onDelete: "cascade" }),
    userId: (0, mysql_core_1.int)("user_id").notNull().references(() => exports.usersTable.id, { onDelete: "cascade" }),
    comment: (0, mysql_core_1.text)("comment").notNull(),
    createdAt: (0, mysql_core_1.timestamp)("created_at").defaultNow(),
    updatedAt: (0, mysql_core_1.timestamp)("updated_at").defaultNow().onUpdateNow(),
});
exports.categoriesTable = (0, mysql_core_1.mysqlTable)("categories", {
    id: (0, mysql_core_1.int)("id").autoincrement().primaryKey(),
    name: (0, mysql_core_1.varchar)("name", { length: 100 }).notNull(),
    slug: (0, mysql_core_1.varchar)("slug", { length: 100 }).notNull().unique(),
    description: (0, mysql_core_1.text)("description"),
    imageUrl: (0, mysql_core_1.text)("image_url"),
    isActive: (0, mysql_core_1.boolean)("is_active").notNull().default(true),
    createdAt: (0, mysql_core_1.timestamp)("created_at").defaultNow(),
    updatedAt: (0, mysql_core_1.timestamp)("updated_at").defaultNow().onUpdateNow(),
});
exports.productsTable = (0, mysql_core_1.mysqlTable)("products", {
    id: (0, mysql_core_1.int)("id").autoincrement().primaryKey(),
    categoryId: (0, mysql_core_1.int)("category_id").notNull().references(() => exports.categoriesTable.id, { onDelete: "restrict" }),
    name: (0, mysql_core_1.varchar)("name", { length: 180 }).notNull(),
    slug: (0, mysql_core_1.varchar)("slug", { length: 180 }).notNull().unique(),
    description: (0, mysql_core_1.text)("description").notNull(),
    price: (0, mysql_core_1.int)("price", { unsigned: true }).notNull(),
    compareAtPrice: (0, mysql_core_1.int)("compare_at_price", { unsigned: true }),
    stock: (0, mysql_core_1.int)("stock").notNull().default(0),
    soldCount: (0, mysql_core_1.int)("sold_count").notNull().default(0),
    imageUrl: (0, mysql_core_1.text)("image_url").notNull().default(""),
    gallery: (0, mysql_core_1.text)("gallery"),
    sizes: (0, mysql_core_1.text)("sizes"),
    badge: (0, mysql_core_1.mysqlEnum)("badge", exports.PRODUCT_BADGES),
    isActive: (0, mysql_core_1.boolean)("is_active").notNull().default(true),
    isFeatured: (0, mysql_core_1.boolean)("is_featured").notNull().default(false),
    createdAt: (0, mysql_core_1.timestamp)("created_at").defaultNow(),
    updatedAt: (0, mysql_core_1.timestamp)("updated_at").defaultNow().onUpdateNow(),
}, (table) => [
    (0, mysql_core_1.index)("products_category_idx").on(table.categoryId),
    (0, mysql_core_1.index)("products_created_idx").on(table.createdAt),
    (0, mysql_core_1.index)("products_price_idx").on(table.price),
]);
exports.cartsTable = (0, mysql_core_1.mysqlTable)("carts", {
    id: (0, mysql_core_1.int)("id").autoincrement().primaryKey(),
    userId: (0, mysql_core_1.int)("user_id").notNull().references(() => exports.usersTable.id, { onDelete: "cascade" }),
    createdAt: (0, mysql_core_1.timestamp)("created_at").defaultNow(),
    updatedAt: (0, mysql_core_1.timestamp)("updated_at").defaultNow().onUpdateNow(),
}, (table) => [(0, mysql_core_1.uniqueIndex)("carts_user_unique").on(table.userId)]);
exports.cartItemsTable = (0, mysql_core_1.mysqlTable)("cart_items", {
    id: (0, mysql_core_1.int)("id").autoincrement().primaryKey(),
    cartId: (0, mysql_core_1.int)("cart_id").notNull().references(() => exports.cartsTable.id, { onDelete: "cascade" }),
    productId: (0, mysql_core_1.int)("product_id").notNull().references(() => exports.productsTable.id, { onDelete: "cascade" }),
    quantity: (0, mysql_core_1.int)("quantity").notNull().default(1),
    size: (0, mysql_core_1.varchar)("size", { length: 20 }).notNull().default(""),
    selected: (0, mysql_core_1.boolean)("selected").notNull().default(true),
    createdAt: (0, mysql_core_1.timestamp)("created_at").defaultNow(),
    updatedAt: (0, mysql_core_1.timestamp)("updated_at").defaultNow().onUpdateNow(),
}, (table) => [
    (0, mysql_core_1.uniqueIndex)("cart_items_unique").on(table.cartId, table.productId, table.size),
    (0, mysql_core_1.index)("cart_items_cart_idx").on(table.cartId),
]);
exports.ordersTable = (0, mysql_core_1.mysqlTable)("orders", {
    id: (0, mysql_core_1.int)("id").autoincrement().primaryKey(),
    orderNumber: (0, mysql_core_1.varchar)("order_number", { length: 50 }).notNull().unique(),
    userId: (0, mysql_core_1.int)("user_id").notNull().references(() => exports.usersTable.id, { onDelete: "restrict" }),
    recipientName: (0, mysql_core_1.varchar)("recipient_name", { length: 100 }).notNull(),
    phone: (0, mysql_core_1.varchar)("phone", { length: 30 }).notNull(),
    addressLine: (0, mysql_core_1.text)("address_line").notNull(),
    city: (0, mysql_core_1.varchar)("city", { length: 100 }).notNull(),
    province: (0, mysql_core_1.varchar)("province", { length: 100 }).notNull(),
    postalCode: (0, mysql_core_1.varchar)("postal_code", { length: 20 }).notNull(),
    note: (0, mysql_core_1.text)("note"),
    subtotal: (0, mysql_core_1.int)("subtotal", { unsigned: true }).notNull(),
    shippingCost: (0, mysql_core_1.int)("shipping_cost", { unsigned: true }).notNull().default(0),
    discount: (0, mysql_core_1.int)("discount", { unsigned: true }).notNull().default(0),
    total: (0, mysql_core_1.int)("total", { unsigned: true }).notNull(),
    status: (0, mysql_core_1.mysqlEnum)("status", exports.ORDER_STATUS).notNull().default("pending"),
    paymentStatus: (0, mysql_core_1.mysqlEnum)("payment_status", exports.PAYMENT_STATUS).notNull().default("pending"),
    paymentMethod: (0, mysql_core_1.varchar)("payment_method", { length: 50 }).notNull().default("qris"),
    paidAt: (0, mysql_core_1.timestamp)("paid_at"),
    expiresAt: (0, mysql_core_1.timestamp)("expires_at"),
    createdAt: (0, mysql_core_1.timestamp)("created_at").defaultNow(),
    updatedAt: (0, mysql_core_1.timestamp)("updated_at").defaultNow().onUpdateNow(),
}, (table) => [(0, mysql_core_1.index)("orders_user_idx").on(table.userId), (0, mysql_core_1.index)("orders_created_idx").on(table.createdAt)]);
exports.orderItemsTable = (0, mysql_core_1.mysqlTable)("order_items", {
    id: (0, mysql_core_1.int)("id").autoincrement().primaryKey(),
    orderId: (0, mysql_core_1.int)("order_id").notNull().references(() => exports.ordersTable.id, { onDelete: "cascade" }),
    productId: (0, mysql_core_1.int)("product_id").notNull().references(() => exports.productsTable.id, { onDelete: "restrict" }),
    productName: (0, mysql_core_1.varchar)("product_name", { length: 180 }).notNull(),
    productImage: (0, mysql_core_1.text)("product_image"),
    size: (0, mysql_core_1.varchar)("size", { length: 20 }).notNull().default(""),
    quantity: (0, mysql_core_1.int)("quantity").notNull(),
    unitPrice: (0, mysql_core_1.int)("unit_price", { unsigned: true }).notNull(),
    subtotal: (0, mysql_core_1.int)("subtotal", { unsigned: true }).notNull(),
    createdAt: (0, mysql_core_1.timestamp)("created_at").defaultNow(),
}, (table) => [(0, mysql_core_1.index)("order_items_order_idx").on(table.orderId)]);
exports.paymentsTable = (0, mysql_core_1.mysqlTable)("payments", {
    id: (0, mysql_core_1.int)("id").autoincrement().primaryKey(),
    orderId: (0, mysql_core_1.int)("order_id").notNull().references(() => exports.ordersTable.id, { onDelete: "cascade" }),
    provider: (0, mysql_core_1.mysqlEnum)("provider", exports.PAYMENT_PROVIDERS).notNull().default("midtrans"),
    method: (0, mysql_core_1.varchar)("method", { length: 50 }).notNull().default("qris"),
    transactionId: (0, mysql_core_1.varchar)("transaction_id", { length: 100 }).unique(),
    qrCode: (0, mysql_core_1.text)("qr_code"),
    qrImageUrl: (0, mysql_core_1.text)("qr_image_url"),
    status: (0, mysql_core_1.mysqlEnum)("status", exports.PAYMENT_STATUS).notNull().default("pending"),
    amount: (0, mysql_core_1.int)("amount", { unsigned: true }).notNull(),
    rawCallback: (0, mysql_core_1.text)("raw_callback"),
    paidAt: (0, mysql_core_1.timestamp)("paid_at"),
    expiresAt: (0, mysql_core_1.timestamp)("expires_at"),
    createdAt: (0, mysql_core_1.timestamp)("created_at").defaultNow(),
    updatedAt: (0, mysql_core_1.timestamp)("updated_at").defaultNow().onUpdateNow(),
}, (table) => [(0, mysql_core_1.uniqueIndex)("payments_order_unique").on(table.orderId)]);
