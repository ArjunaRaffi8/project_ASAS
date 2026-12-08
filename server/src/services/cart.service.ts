import { and, eq, inArray } from "drizzle-orm";
import { db } from "../config/db";
import { cartItemsTable, cartsTable, productsTable } from "../config/schema";
import { ApiError } from "../utils/api-error";
import { parseJsonArray } from "../utils/format";
import { FREE_SHIPPING_THRESHOLD, shippingCostFor } from "../utils/shipping";

type AddItemInput = { productId: number; quantity: number; size: string };

const emptyCart = () => ({
  items: [],
  summary: {
    itemCount: 0,
    totalQuantity: 0,
    selectedQuantity: 0,
    subtotal: 0,
    shipping: 0,
    total: 0,
    freeShippingRemaining: FREE_SHIPPING_THRESHOLD,
  },
});

const findCart = (userId: number) =>
  db.query.cartsTable.findFirst({ where: eq(cartsTable.userId, userId) });

export const ensureCart = async (userId: number) => {
  const existing = await findCart(userId);
  if (existing) return existing;

  const [inserted] = await db.insert(cartsTable).values({ userId }).$returningId();
  const created = await db.query.cartsTable.findFirst({ where: eq(cartsTable.id, inserted.id) });
  if (!created) throw new ApiError(500, "Gagal membuat keranjang");
  return created;
};

export const getCartView = async (userId: number) => {
  const cart = await findCart(userId);
  if (!cart) return emptyCart();

  const rows = await db.query.cartItemsTable.findMany({
    where: eq(cartItemsTable.cartId, cart.id),
  });
  if (!rows.length) return emptyCart();

  const productIds = [...new Set(rows.map((row) => row.productId))];
  const products = await db
    .select()
    .from(productsTable)
    .where(inArray(productsTable.id, productIds));
  const productMap = new Map(products.map((product) => [product.id, product]));

  const items = rows
    .map((row) => {
      const product = productMap.get(row.productId);
      if (!product) return null;
      const available = product.isActive && product.stock > 0;
      return {
        id: row.id,
        productId: product.id,
        name: product.name,
        slug: product.slug,
        imageUrl: product.imageUrl,
        price: product.price,
        size: row.size,
        quantity: row.quantity,
        selected: row.selected && available,
        available,
        stock: product.stock,
        lineTotal: product.price * row.quantity,
      };
    })
    .filter((item) => item !== null);

  const selected = items.filter((item) => item.selected);
  const subtotal = selected.reduce((sum, item) => sum + item.lineTotal, 0);
  const shipping = shippingCostFor(subtotal);

  return {
    items,
    summary: {
      itemCount: items.length,
      totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
      selectedQuantity: selected.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      shipping,
      total: subtotal + shipping,
      freeShippingRemaining: Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal),
    },
  };
};

export const addItem = async (userId: number, input: AddItemInput) => {
  const product = await db.query.productsTable.findFirst({
    where: eq(productsTable.id, input.productId),
  });
  if (!product || !product.isActive) throw new ApiError(404, "Produk tidak tersedia");

  const sizes = parseJsonArray(product.sizes);
  if (sizes.length && !sizes.includes(input.size)) {
    throw new ApiError(400, `Ukuran tersedia: ${sizes.join(", ")}`);
  }
  const size = sizes.length ? input.size : "";

  const cart = await ensureCart(userId);
  const existing = await db.query.cartItemsTable.findFirst({
    where: and(
      eq(cartItemsTable.cartId, cart.id),
      eq(cartItemsTable.productId, product.id),
      eq(cartItemsTable.size, size),
    ),
  });

  const nextQuantity = (existing?.quantity ?? 0) + input.quantity;
  if (nextQuantity > product.stock) {
    throw new ApiError(400, `Stok tersedia hanya ${product.stock} pcs`);
  }

  if (existing) {
    await db
      .update(cartItemsTable)
      .set({ quantity: nextQuantity, selected: true })
      .where(eq(cartItemsTable.id, existing.id));
  } else {
    await db.insert(cartItemsTable).values({
      cartId: cart.id,
      productId: product.id,
      quantity: input.quantity,
      size,
      selected: true,
    });
  }

  return getCartView(userId);
};

const findItem = async (userId: number, itemId: number) => {
  const cart = await findCart(userId);
  if (!cart) throw new ApiError(404, "Item keranjang tidak ditemukan");

  const item = await db.query.cartItemsTable.findFirst({
    where: and(eq(cartItemsTable.id, itemId), eq(cartItemsTable.cartId, cart.id)),
  });
  if (!item) throw new ApiError(404, "Item keranjang tidak ditemukan");
  return item;
};

export const updateQuantity = async (userId: number, itemId: number, quantity: number) => {
  const item = await findItem(userId, itemId);
  const product = await db.query.productsTable.findFirst({
    where: eq(productsTable.id, item.productId),
  });
  if (!product) throw new ApiError(404, "Produk tidak ditemukan");
  if (quantity > product.stock) {
    throw new ApiError(400, `Stok tersedia hanya ${product.stock} pcs`);
  }

  await db.update(cartItemsTable).set({ quantity }).where(eq(cartItemsTable.id, item.id));
  return getCartView(userId);
};

export const setSelected = async (userId: number, itemId: number, selected: boolean) => {
  const item = await findItem(userId, itemId);
  await db.update(cartItemsTable).set({ selected }).where(eq(cartItemsTable.id, item.id));
  return getCartView(userId);
};

export const removeItem = async (userId: number, itemId: number) => {
  const item = await findItem(userId, itemId);
  await db.delete(cartItemsTable).where(eq(cartItemsTable.id, item.id));
  return getCartView(userId);
};

export const clearCart = async (userId: number) => {
  const cart = await findCart(userId);
  if (!cart) return;
  await db.delete(cartItemsTable).where(eq(cartItemsTable.cartId, cart.id));
};
