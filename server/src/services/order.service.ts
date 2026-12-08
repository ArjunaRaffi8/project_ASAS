import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../config/db";
import {
  orderItemsTable,
  ordersTable,
  paymentsTable,
  productsTable,
  usersTable,
} from "../config/schema";
import { ApiError } from "../utils/api-error";
import { shippingCostFor } from "../utils/shipping";
import { getCartView, clearCart } from "./cart.service";
import {
  paymentGateway,
  PaymentGatewayError,
  type PaymentStatus,
  type WebhookPayload,
} from "./payment/gateway";
import type { checkoutSchema, orderStatusSchema } from "../validations/order.validations";
import type { z } from "zod";

type CheckoutInput = z.infer<typeof checkoutSchema>;
type OrderStatusInput = z.infer<typeof orderStatusSchema>;

const PAYMENT_DURATION_MS = 15 * 60 * 1000;

const generateOrderNumber = () => {
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `RS-${stamp}-${random}`;
};

export const getOrderView = async (orderId: number, userId?: number) => {
  const order = await db.query.ordersTable.findFirst({
    where: userId ? and(eq(ordersTable.id, orderId), eq(ordersTable.userId, userId)) : eq(ordersTable.id, orderId),
  });
  if (!order) throw new ApiError(404, "Pesanan tidak ditemukan");

  const items = await db.query.orderItemsTable.findMany({
    where: eq(orderItemsTable.orderId, order.id),
  });
  const payment = await db.query.paymentsTable.findFirst({
    where: eq(paymentsTable.orderId, order.id),
  });

  return { ...order, items, payment: payment || null };
};

export const listOrders = async (userId?: number) => {
  const orders = await db
    .select()
    .from(ordersTable)
    .where(userId ? eq(ordersTable.userId, userId) : undefined)
    .orderBy(desc(ordersTable.createdAt));

  return Promise.all(orders.map((order) => getOrderView(order.id)));
};

export const createOrder = async (userId: number, input: CheckoutInput) => {
  const cart = await getCartView(userId);
  const selected = cart.items.filter((item) => item.selected && item.available);
  if (!selected.length) throw new ApiError(400, "Pilih minimal satu produk untuk checkout");

  for (const item of selected) {
    const product = await db.query.productsTable.findFirst({
      where: eq(productsTable.id, item.productId),
    });
    if (!product || !product.isActive || product.stock < item.quantity) {
      throw new ApiError(400, `Stok ${item.name} tidak mencukupi`);
    }
  }

  const subtotal = selected.reduce((sum, item) => sum + item.lineTotal, 0);
  const shippingCost = shippingCostFor(subtotal);
  const total = subtotal + shippingCost;
  const orderNumber = generateOrderNumber();
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + PAYMENT_DURATION_MS);

  const created = await db.transaction(async (tx) => {
    const [orderInsert] = await tx
      .insert(ordersTable)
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
      await tx.insert(orderItemsTable).values({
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
        .update(productsTable)
        .set({ stock: sql`${productsTable.stock} - ${item.quantity}` })
        .where(eq(productsTable.id, item.productId));
    }

    const [paymentInsert] = await tx
      .insert(paymentsTable)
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

  if (paymentGateway.isConfigured()) {
    try {
      const charge = await paymentGateway.createCharge({ orderNumber, amount: total });
      const gatewayExpiresAt =
        charge.expiresAt && charge.expiresAt.getTime() > createdAt.getTime()
          ? charge.expiresAt
          : expiresAt;
      if (charge.expiresAt && charge.expiresAt.getTime() <= createdAt.getTime()) {
        console.warn(
          `[payment] expiry_time dari Midtrans untuk order ${orderNumber} tidak valid (${charge.expiresAt.toISOString()}); memakai ${expiresAt.toISOString()}.`,
        );
      }

      await db
        .update(paymentsTable)
        .set({
          transactionId: charge.transactionId,
          qrCode: charge.qrCode,
          qrImageUrl: charge.qrImageUrl,
          expiresAt: gatewayExpiresAt,
        })
        .where(eq(paymentsTable.id, created.paymentId));
    } catch (error) {
      const status = error instanceof PaymentGatewayError ? `HTTP ${error.httpStatus}: ` : "";
      const message = error instanceof Error ? error.message : String(error);
      console.error(
        `[payment] Gagal membuat charge Midtrans untuk order ${orderNumber}: ${status}${message}`,
      );
    }
  } else {
    console.warn(
      `[payment] Midtrans belum dikonfigurasi (MIDTRANS_SERVER_KEY kosong); order ${orderNumber} tersimpan tanpa QRIS.`,
    );
  }

  await clearCart(userId);
  return getOrderView(created.orderId, userId);
};

export const getPaymentByOrderNumber = async (orderNumber: string, userId?: number) => {
  const order = await db.query.ordersTable.findFirst({
    where: userId
      ? and(eq(ordersTable.orderNumber, orderNumber), eq(ordersTable.userId, userId))
      : eq(ordersTable.orderNumber, orderNumber),
  });
  if (!order) throw new ApiError(404, "Pesanan tidak ditemukan");

  const payment = await db.query.paymentsTable.findFirst({
    where: eq(paymentsTable.orderId, order.id),
  });
  if (!payment) throw new ApiError(404, "Pembayaran tidak ditemukan");

  return { payment, order: { id: order.id, orderNumber: order.orderNumber, total: order.total, paymentStatus: order.paymentStatus } };
};

const restoreStock = async (orderId: number) => {
  const items = await db.query.orderItemsTable.findMany({
    where: eq(orderItemsTable.orderId, orderId),
  });
  for (const item of items) {
    await db
      .update(productsTable)
      .set({ stock: sql`${productsTable.stock} + ${item.quantity}` })
      .where(eq(productsTable.id, item.productId));
  }
};

export const processWebhook = async (payload: WebhookPayload, signatureValid: boolean) => {
  if (!signatureValid) throw new ApiError(401, "Signature webhook tidak valid");

  const order = await db.query.ordersTable.findFirst({
    where: eq(ordersTable.orderNumber, payload.order_id),
  });
  if (!order) throw new ApiError(404, "Order ID tidak ditemukan");

  const payment = await db.query.paymentsTable.findFirst({
    where: eq(paymentsTable.orderId, order.id),
  });
  if (!payment) throw new ApiError(404, "Pembayaran tidak ditemukan");

  const nextStatus = paymentGateway.mapWebhookStatus(payload);
  const isCancelledOrder = order.status === "cancelled";
  if (payment.status === "success" && nextStatus !== "success") return getOrderView(order.id);
  if (payment.status === nextStatus) return getOrderView(order.id);

  if (nextStatus === "success" && payment.status !== "success" && !isCancelledOrder) {
    const items = await db.query.orderItemsTable.findMany({
      where: eq(orderItemsTable.orderId, order.id),
    });
    for (const item of items) {
      await db
        .update(productsTable)
        .set({ soldCount: sql`${productsTable.soldCount} + ${item.quantity}` })
        .where(eq(productsTable.id, item.productId));
    }
  }

  if (
    (nextStatus === "expired" || nextStatus === "failed" || nextStatus === "refunded") &&
    payment.status === "pending"
  ) {
    await restoreStock(order.id);
  }

  const paidAt = nextStatus === "success" ? new Date() : null;
  await db
    .update(paymentsTable)
    .set({
      status: nextStatus as PaymentStatus,
      transactionId: payload.transaction_id || payment.transactionId,
      rawCallback: JSON.stringify(payload),
      paidAt,
    })
    .where(eq(paymentsTable.id, payment.id));

  await db
    .update(ordersTable)
    .set({
      paymentStatus: nextStatus as "pending" | "success" | "expired" | "failed" | "refunded",
      status: isCancelledOrder
        ? "cancelled"
        : nextStatus === "success"
          ? "processing"
          : nextStatus === "pending"
            ? "pending"
            : "cancelled",
      paidAt,
    })
    .where(eq(ordersTable.id, order.id));

  return getOrderView(order.id);
};

export const cancelOrder = async (orderId: number, userId: number) => {
  const order = await getOrderView(orderId, userId);
  if (order.paymentStatus !== "pending") throw new ApiError(400, "Pesanan tidak dapat dibatalkan");

  if (order.payment) {
    await db
      .update(paymentsTable)
      .set({ status: "expired" })
      .where(eq(paymentsTable.id, order.payment.id));
  }
  await db
    .update(ordersTable)
    .set({ paymentStatus: "expired", status: "cancelled" })
    .where(eq(ordersTable.id, order.id));
  await restoreStock(order.id);

  return getOrderView(order.id, userId);
};

export const updateOrderStatus = async (orderId: number, input: OrderStatusInput) => {
  const order = await db.query.ordersTable.findFirst({
    where: eq(ordersTable.id, orderId),
  });
  if (!order) throw new ApiError(404, "Pesanan tidak ditemukan");

  await db.update(ordersTable).set({ status: input.status }).where(eq(ordersTable.id, orderId));
  return getOrderView(orderId);
};

export const getDashboardStats = async () => {
  const [orderStats] = await db
    .select({
      totalOrders: sql<number>`count(*)`,
      revenue: sql<number>`coalesce(sum(case when ${ordersTable.paymentStatus} = 'success' then ${ordersTable.total} else 0 end), 0)`,
    })
    .from(ordersTable);
  const [productStats] = await db
    .select({
      totalProducts: sql<number>`count(*)`,
      lowStock: sql<number>`coalesce(sum(case when ${productsTable.stock} <= 5 then 1 else 0 end), 0)`,
    })
    .from(productsTable)
    .where(eq(productsTable.isActive, true));
  const [userStats] = await db.select({ totalUsers: sql<number>`count(*)` }).from(usersTable);

  return {
    totalOrders: Number(orderStats?.totalOrders ?? 0),
    revenue: Number(orderStats?.revenue ?? 0),
    totalProducts: Number(productStats?.totalProducts ?? 0),
    lowStock: Number(productStats?.lowStock ?? 0),
    totalUsers: Number(userStats?.totalUsers ?? 0),
  };
};

export const getLowStockProducts = async () =>
  db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      stock: productsTable.stock,
      imageUrl: productsTable.imageUrl,
    })
    .from(productsTable)
    .where(and(eq(productsTable.isActive, true), sql`${productsTable.stock} <= 5`))
    .orderBy(productsTable.stock)
    .limit(8);

export const getRecentOrders = async (limit = 6) => {
  const orders = await db
    .select()
    .from(ordersTable)
    .orderBy(desc(ordersTable.createdAt))
    .limit(limit);
  return Promise.all(orders.map((order) => getOrderView(order.id)));
};
