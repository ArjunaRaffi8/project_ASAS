import {
  mysqlTable,
  mysqlEnum,
  int,
  varchar,
  text,
  timestamp,
  boolean,
  uniqueIndex,
  index,
} from "drizzle-orm/mysql-core";

export const USER_ROLES = ["user", "admin"] as const;

export const POST_STATUS = ["delete", "published"] as const;

export const PRODUCT_BADGES = ["new", "best", "sale"] as const;

export const ORDER_STATUS = ["pending", "processing", "shipped", "completed", "cancelled"] as const;

export const PAYMENT_STATUS = ["pending", "success", "expired", "failed", "refunded"] as const;

export const PAYMENT_PROVIDERS = ["midtrans"] as const;

export const usersTable = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 50 }).notNull(),
  email: varchar("email", { length: 100 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  fullName: varchar("full_name", { length: 100 }),
  phone: varchar("phone", { length: 30 }),
  address: text("address"),
  role: mysqlEnum("role", USER_ROLES).notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

export const postsTable = mysqlTable(
  "posts",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull().unique(),
    content: text("content").notNull(),
    imageUrl: text("image_url"),
    imagePublicId: varchar("image_public_id", { length: 255 }),
    status: mysqlEnum("status", POST_STATUS).notNull().default("published"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
  },
  (table) => [index("posts_status_created_idx").on(table.status, table.createdAt)],
);

export const commentsTable = mysqlTable("comments", {
  id: int("id").autoincrement().primaryKey(),
  postId: int("post_id").notNull().references(() => postsTable.id, { onDelete: "cascade" }),
  userId: int("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  comment: text("comment").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

export const categoriesTable = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  description: text("description"),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

export const productsTable = mysqlTable(
  "products",
  {
    id: int("id").autoincrement().primaryKey(),
    categoryId: int("category_id").notNull().references(() => categoriesTable.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 180 }).notNull(),
    slug: varchar("slug", { length: 180 }).notNull().unique(),
    description: text("description").notNull(),
    price: int("price", { unsigned: true }).notNull(),
    compareAtPrice: int("compare_at_price", { unsigned: true }),
    stock: int("stock").notNull().default(0),
    soldCount: int("sold_count").notNull().default(0),
    imageUrl: text("image_url").notNull().default(""),
    gallery: text("gallery"),
    sizes: text("sizes"),
    badge: mysqlEnum("badge", PRODUCT_BADGES),
    isActive: boolean("is_active").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
  },
  (table) => [
    index("products_category_idx").on(table.categoryId),
    index("products_created_idx").on(table.createdAt),
    index("products_price_idx").on(table.price),
  ],
);

export const cartsTable = mysqlTable(
  "carts",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
  },
  (table) => [uniqueIndex("carts_user_unique").on(table.userId)],
);

export const cartItemsTable = mysqlTable(
  "cart_items",
  {
    id: int("id").autoincrement().primaryKey(),
    cartId: int("cart_id").notNull().references(() => cartsTable.id, { onDelete: "cascade" }),
    productId: int("product_id").notNull().references(() => productsTable.id, { onDelete: "cascade" }),
    quantity: int("quantity").notNull().default(1),
    size: varchar("size", { length: 20 }).notNull().default(""),
    selected: boolean("selected").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex("cart_items_unique").on(table.cartId, table.productId, table.size),
    index("cart_items_cart_idx").on(table.cartId),
  ],
);

export const ordersTable = mysqlTable(
  "orders",
  {
    id: int("id").autoincrement().primaryKey(),
    orderNumber: varchar("order_number", { length: 50 }).notNull().unique(),
    userId: int("user_id").notNull().references(() => usersTable.id, { onDelete: "restrict" }),
    recipientName: varchar("recipient_name", { length: 100 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    addressLine: text("address_line").notNull(),
    city: varchar("city", { length: 100 }).notNull(),
    province: varchar("province", { length: 100 }).notNull(),
    postalCode: varchar("postal_code", { length: 20 }).notNull(),
    note: text("note"),
    subtotal: int("subtotal", { unsigned: true }).notNull(),
    shippingCost: int("shipping_cost", { unsigned: true }).notNull().default(0),
    discount: int("discount", { unsigned: true }).notNull().default(0),
    total: int("total", { unsigned: true }).notNull(),
    status: mysqlEnum("status", ORDER_STATUS).notNull().default("pending"),
    paymentStatus: mysqlEnum("payment_status", PAYMENT_STATUS).notNull().default("pending"),
    paymentMethod: varchar("payment_method", { length: 50 }).notNull().default("qris"),
    paidAt: timestamp("paid_at"),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
  },
  (table) => [index("orders_user_idx").on(table.userId), index("orders_created_idx").on(table.createdAt)],
);

export const orderItemsTable = mysqlTable(
  "order_items",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("order_id").notNull().references(() => ordersTable.id, { onDelete: "cascade" }),
    productId: int("product_id").notNull().references(() => productsTable.id, { onDelete: "restrict" }),
    productName: varchar("product_name", { length: 180 }).notNull(),
    productImage: text("product_image"),
    size: varchar("size", { length: 20 }).notNull().default(""),
    quantity: int("quantity").notNull(),
    unitPrice: int("unit_price", { unsigned: true }).notNull(),
    subtotal: int("subtotal", { unsigned: true }).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)],
);

export const paymentsTable = mysqlTable(
  "payments",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("order_id").notNull().references(() => ordersTable.id, { onDelete: "cascade" }),
    provider: mysqlEnum("provider", PAYMENT_PROVIDERS).notNull().default("midtrans"),
    method: varchar("method", { length: 50 }).notNull().default("qris"),
    transactionId: varchar("transaction_id", { length: 100 }).unique(),
    qrCode: text("qr_code"),
    qrImageUrl: text("qr_image_url"),
    status: mysqlEnum("status", PAYMENT_STATUS).notNull().default("pending"),
    amount: int("amount", { unsigned: true }).notNull(),
    rawCallback: text("raw_callback"),
    paidAt: timestamp("paid_at"),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
  },
  (table) => [uniqueIndex("payments_order_unique").on(table.orderId)],
);
