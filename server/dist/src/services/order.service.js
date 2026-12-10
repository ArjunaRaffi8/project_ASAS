"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRecentOrders = exports.getLowStockProducts = exports.getDashboardStats = exports.updateOrderStatus = exports.cancelOrder = exports.processWebhook = exports.getPaymentByOrderNumber = exports.createOrder = exports.listOrders = exports.getOrderView = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const db_1 = require("../config/db");
const schema_1 = require("../config/schema");
const api_error_1 = require("../utils/api-error");
const shipping_1 = require("../utils/shipping");
const cart_service_1 = require("./cart.service");
const gateway_1 = require("./payment/gateway");
const PAYMENT_DURATION_MS = 15 * 60 * 1000;
const generateOrderNumber = () => {
    const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
    const random = Math.floor(1000 + Math.random() * 9000);
    return `RS-${stamp}-${random}`;
};
const getOrderView = async (orderId, userId) => {
    const order = await db_1.db.query.ordersTable.findFirst({
        where: userId ? (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.ordersTable.id, orderId), (0, drizzle_orm_1.eq)(schema_1.ordersTable.userId, userId)) : (0, drizzle_orm_1.eq)(schema_1.ordersTable.id, orderId),
    });
    if (!order)
        throw new api_error_1.ApiError(404, "Pesanan tidak ditemukan");
    const items = await db_1.db.query.orderItemsTable.findMany({
        where: (0, drizzle_orm_1.eq)(schema_1.orderItemsTable.orderId, order.id),
    });
    const payment = await db_1.db.query.paymentsTable.findFirst({
        where: (0, drizzle_orm_1.eq)(schema_1.paymentsTable.orderId, order.id),
    });
    return { ...order, items, payment: payment || null };
};
exports.getOrderView = getOrderView;
const listOrders = async (userId) => {
    const orders = await db_1.db
        .select()
        .from(schema_1.ordersTable)
        .where(userId ? (0, drizzle_orm_1.eq)(schema_1.ordersTable.userId, userId) : undefined)
        .orderBy((0, drizzle_orm_1.desc)(schema_1.ordersTable.createdAt));
    return Promise.all(orders.map((order) => (0, exports.getOrderView)(order.id)));
};
exports.listOrders = listOrders;
const createOrder = async (userId, input) => {
    const cart = await (0, cart_service_1.getCartView)(userId);
    const selected = cart.items.filter((item) => item.selected && item.available);
    if (!selected.length)
        throw new api_error_1.ApiError(400, "Pilih minimal satu produk untuk checkout");
    for (const item of selected) {
        const product = await db_1.db.query.productsTable.findFirst({
            where: (0, drizzle_orm_1.eq)(schema_1.productsTable.id, item.productId),
        });
        if (!product || !product.isActive || product.stock < item.quantity) {
            throw new api_error_1.ApiError(400, `Stok ${item.name} tidak mencukupi`);
        }
    }
    const subtotal = selected.reduce((sum, item) => sum + item.lineTotal, 0);
    const shippingCost = (0, shipping_1.shippingCostFor)(subtotal);
    const total = subtotal + shippingCost;
    const orderNumber = generateOrderNumber();
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + PAYMENT_DURATION_MS);
    const created = await db_1.db.transaction(async (tx) => {
        const [orderInsert] = await tx
            .insert(schema_1.ordersTable)
            .values({
            orderNumber,
            userId,
            recipientName: input.recipientName,
            phone: input.phone,
            addressLine: input.addressLine,
            city: input.city,
            province: input.province,
            postalCode: input.postalCode,
            note: input.note ?? null,
            subtotal,
            shippingCost,
            discount: 0,
            total,
            status: "pending",
            paymentStatus: "pending",
            paymentMethod: input.paymentMethod,
            expiresAt,
            createdAt,
        })
            .$returningId();
        for (const item of selected) {
            await tx.insert(schema_1.orderItemsTable).values({
                orderId: orderInsert.id,
                productId: item.productId,
                productName: item.name,
                productImage: item.imageUrl,
                size: item.size,
                quantity: item.quantity,
                unitPrice: item.price,
                subtotal: item.lineTotal,
            });
            await tx
                .update(schema_1.productsTable)
                .set({ stock: (0, drizzle_orm_1.sql) `${schema_1.productsTable.stock} - ${item.quantity}` })
                .where((0, drizzle_orm_1.eq)(schema_1.productsTable.id, item.productId));
        }
        const [paymentInsert] = await tx
            .insert(schema_1.paymentsTable)
            .values({
            orderId: orderInsert.id,
            provider: "midtrans",
            method: "qris",
            status: "pending",
            amount: total,
            expiresAt,
        })
            .$returningId();
        return { orderId: orderInsert.id, paymentId: paymentInsert.id };
    });
    if (gateway_1.paymentGateway.isConfigured()) {
        try {
            const charge = await gateway_1.paymentGateway.createCharge({ orderNumber, amount: total });
            const gatewayExpiresAt = charge.expiresAt && charge.expiresAt.getTime() > createdAt.getTime()
                ? charge.expiresAt
                : expiresAt;
            if (charge.expiresAt && charge.expiresAt.getTime() <= createdAt.getTime()) {
                console.warn(`[payment] expiry_time dari Midtrans untuk order ${orderNumber} tidak valid (${charge.expiresAt.toISOString()}); memakai ${expiresAt.toISOString()}.`);
            }
            await db_1.db
                .update(schema_1.paymentsTable)
                .set({
                transactionId: charge.transactionId,
                qrCode: charge.qrCode,
                qrImageUrl: charge.qrImageUrl,
                expiresAt: gatewayExpiresAt,
            })
                .where((0, drizzle_orm_1.eq)(schema_1.paymentsTable.id, created.paymentId));
        }
        catch (error) {
            const status = error instanceof gateway_1.PaymentGatewayError ? `HTTP ${error.httpStatus}: ` : "";
            const message = error instanceof Error ? error.message : String(error);
            console.error(`[payment] Gagal membuat charge Midtrans untuk order ${orderNumber}: ${status}${message}`);
        }
    }
    else {
        console.warn(`[payment] Midtrans belum dikonfigurasi (MIDTRANS_SERVER_KEY kosong); order ${orderNumber} tersimpan tanpa QRIS.`);
    }
    await (0, cart_service_1.clearCart)(userId);
    return (0, exports.getOrderView)(created.orderId, userId);
};
exports.createOrder = createOrder;
const getPaymentByOrderNumber = async (orderNumber, userId) => {
    const order = await db_1.db.query.ordersTable.findFirst({
        where: userId
            ? (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.ordersTable.orderNumber, orderNumber), (0, drizzle_orm_1.eq)(schema_1.ordersTable.userId, userId))
            : (0, drizzle_orm_1.eq)(schema_1.ordersTable.orderNumber, orderNumber),
    });
    if (!order)
        throw new api_error_1.ApiError(404, "Pesanan tidak ditemukan");
    const payment = await db_1.db.query.paymentsTable.findFirst({
        where: (0, drizzle_orm_1.eq)(schema_1.paymentsTable.orderId, order.id),
    });
    if (!payment)
        throw new api_error_1.ApiError(404, "Pembayaran tidak ditemukan");
    return { payment, order: { id: order.id, orderNumber: order.orderNumber, total: order.total, paymentStatus: order.paymentStatus } };
};
exports.getPaymentByOrderNumber = getPaymentByOrderNumber;
const restoreStock = async (orderId) => {
    const items = await db_1.db.query.orderItemsTable.findMany({
        where: (0, drizzle_orm_1.eq)(schema_1.orderItemsTable.orderId, orderId),
    });
    for (const item of items) {
        await db_1.db
            .update(schema_1.productsTable)
            .set({ stock: (0, drizzle_orm_1.sql) `${schema_1.productsTable.stock} + ${item.quantity}` })
            .where((0, drizzle_orm_1.eq)(schema_1.productsTable.id, item.productId));
    }
};
const processWebhook = async (payload, signatureValid) => {
    if (!signatureValid)
        throw new api_error_1.ApiError(401, "Signature webhook tidak valid");
    const order = await db_1.db.query.ordersTable.findFirst({
        where: (0, drizzle_orm_1.eq)(schema_1.ordersTable.orderNumber, payload.order_id),
    });
    if (!order)
        throw new api_error_1.ApiError(404, "Order ID tidak ditemukan");
    const payment = await db_1.db.query.paymentsTable.findFirst({
        where: (0, drizzle_orm_1.eq)(schema_1.paymentsTable.orderId, order.id),
    });
    if (!payment)
        throw new api_error_1.ApiError(404, "Pembayaran tidak ditemukan");
    const nextStatus = gateway_1.paymentGateway.mapWebhookStatus(payload);
    const isCancelledOrder = order.status === "cancelled";
    if (payment.status === "success" && nextStatus !== "success")
        return (0, exports.getOrderView)(order.id);
    if (payment.status === nextStatus)
        return (0, exports.getOrderView)(order.id);
    if (nextStatus === "success" && payment.status !== "success" && !isCancelledOrder) {
        const items = await db_1.db.query.orderItemsTable.findMany({
            where: (0, drizzle_orm_1.eq)(schema_1.orderItemsTable.orderId, order.id),
        });
        for (const item of items) {
            await db_1.db
                .update(schema_1.productsTable)
                .set({ soldCount: (0, drizzle_orm_1.sql) `${schema_1.productsTable.soldCount} + ${item.quantity}` })
                .where((0, drizzle_orm_1.eq)(schema_1.productsTable.id, item.productId));
        }
    }
    if ((nextStatus === "expired" || nextStatus === "failed" || nextStatus === "refunded") &&
        payment.status === "pending") {
        await restoreStock(order.id);
    }
    const paidAt = nextStatus === "success" ? new Date() : null;
    await db_1.db
        .update(schema_1.paymentsTable)
        .set({
        status: nextStatus,
        transactionId: payload.transaction_id || payment.transactionId,
        rawCallback: JSON.stringify(payload),
        paidAt,
    })
        .where((0, drizzle_orm_1.eq)(schema_1.paymentsTable.id, payment.id));
    await db_1.db
        .update(schema_1.ordersTable)
        .set({
        paymentStatus: nextStatus,
        status: isCancelledOrder
            ? "cancelled"
            : nextStatus === "success"
                ? "processing"
                : nextStatus === "pending"
                    ? "pending"
                    : "cancelled",
        paidAt,
    })
        .where((0, drizzle_orm_1.eq)(schema_1.ordersTable.id, order.id));
    return (0, exports.getOrderView)(order.id);
};
exports.processWebhook = processWebhook;
const cancelOrder = async (orderId, userId) => {
    const order = await (0, exports.getOrderView)(orderId, userId);
    if (order.paymentStatus !== "pending")
        throw new api_error_1.ApiError(400, "Pesanan tidak dapat dibatalkan");
    if (order.payment) {
        await db_1.db
            .update(schema_1.paymentsTable)
            .set({ status: "expired" })
            .where((0, drizzle_orm_1.eq)(schema_1.paymentsTable.id, order.payment.id));
    }
    await db_1.db
        .update(schema_1.ordersTable)
        .set({ paymentStatus: "expired", status: "cancelled" })
        .where((0, drizzle_orm_1.eq)(schema_1.ordersTable.id, order.id));
    await restoreStock(order.id);
    return (0, exports.getOrderView)(order.id, userId);
};
exports.cancelOrder = cancelOrder;
const updateOrderStatus = async (orderId, input) => {
    const order = await db_1.db.query.ordersTable.findFirst({
        where: (0, drizzle_orm_1.eq)(schema_1.ordersTable.id, orderId),
    });
    if (!order)
        throw new api_error_1.ApiError(404, "Pesanan tidak ditemukan");
    await db_1.db.update(schema_1.ordersTable).set({ status: input.status }).where((0, drizzle_orm_1.eq)(schema_1.ordersTable.id, orderId));
    return (0, exports.getOrderView)(orderId);
};
exports.updateOrderStatus = updateOrderStatus;
const getDashboardStats = async () => {
    const [orderStats] = await db_1.db
        .select({
        totalOrders: (0, drizzle_orm_1.sql) `count(*)`,
        revenue: (0, drizzle_orm_1.sql) `coalesce(sum(case when ${schema_1.ordersTable.paymentStatus} = 'success' then ${schema_1.ordersTable.total} else 0 end), 0)`,
    })
        .from(schema_1.ordersTable);
    const [productStats] = await db_1.db
        .select({
        totalProducts: (0, drizzle_orm_1.sql) `count(*)`,
        lowStock: (0, drizzle_orm_1.sql) `coalesce(sum(case when ${schema_1.productsTable.stock} <= 5 then 1 else 0 end), 0)`,
    })
        .from(schema_1.productsTable)
        .where((0, drizzle_orm_1.eq)(schema_1.productsTable.isActive, true));
    const [userStats] = await db_1.db.select({ totalUsers: (0, drizzle_orm_1.sql) `count(*)` }).from(schema_1.usersTable);
    return {
        totalOrders: Number(orderStats?.totalOrders ?? 0),
        revenue: Number(orderStats?.revenue ?? 0),
        totalProducts: Number(productStats?.totalProducts ?? 0),
        lowStock: Number(productStats?.lowStock ?? 0),
        totalUsers: Number(userStats?.totalUsers ?? 0),
    };
};
exports.getDashboardStats = getDashboardStats;
const getLowStockProducts = async () => db_1.db
    .select({
    id: schema_1.productsTable.id,
    name: schema_1.productsTable.name,
    stock: schema_1.productsTable.stock,
    imageUrl: schema_1.productsTable.imageUrl,
})
    .from(schema_1.productsTable)
    .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.productsTable.isActive, true), (0, drizzle_orm_1.sql) `${schema_1.productsTable.stock} <= 5`))
    .orderBy(schema_1.productsTable.stock)
    .limit(8);
exports.getLowStockProducts = getLowStockProducts;
const getRecentOrders = async (limit = 6) => {
    const orders = await db_1.db
        .select()
        .from(schema_1.ordersTable)
        .orderBy((0, drizzle_orm_1.desc)(schema_1.ordersTable.createdAt))
        .limit(limit);
    return Promise.all(orders.map((order) => (0, exports.getOrderView)(order.id)));
};
exports.getRecentOrders = getRecentOrders;
