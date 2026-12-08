"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearCart = exports.removeItem = exports.setSelected = exports.updateQuantity = exports.addItem = exports.getCartView = exports.ensureCart = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const db_1 = require("../config/db");
const schema_1 = require("../config/schema");
const api_error_1 = require("../utils/api-error");
const format_1 = require("../utils/format");
const shipping_1 = require("../utils/shipping");
const emptyCart = () => ({
    items: [],
    summary: {
        itemCount: 0,
        totalQuantity: 0,
        selectedQuantity: 0,
        subtotal: 0,
        shipping: 0,
        total: 0,
        freeShippingRemaining: shipping_1.FREE_SHIPPING_THRESHOLD,
    },
});
const findCart = (userId) => db_1.db.query.cartsTable.findFirst({ where: (0, drizzle_orm_1.eq)(schema_1.cartsTable.userId, userId) });
const ensureCart = async (userId) => {
    const existing = await findCart(userId);
    if (existing)
        return existing;
    const [inserted] = await db_1.db.insert(schema_1.cartsTable).values({ userId }).$returningId();
    const created = await db_1.db.query.cartsTable.findFirst({ where: (0, drizzle_orm_1.eq)(schema_1.cartsTable.id, inserted.id) });
    if (!created)
        throw new api_error_1.ApiError(500, "Gagal membuat keranjang");
    return created;
};
exports.ensureCart = ensureCart;
const getCartView = async (userId) => {
    const cart = await findCart(userId);
    if (!cart)
        return emptyCart();
    const rows = await db_1.db.query.cartItemsTable.findMany({
        where: (0, drizzle_orm_1.eq)(schema_1.cartItemsTable.cartId, cart.id),
    });
    if (!rows.length)
        return emptyCart();
    const productIds = [...new Set(rows.map((row) => row.productId))];
    const products = await db_1.db
        .select()
        .from(schema_1.productsTable)
        .where((0, drizzle_orm_1.inArray)(schema_1.productsTable.id, productIds));
    const productMap = new Map(products.map((product) => [product.id, product]));
    const items = rows
        .map((row) => {
        const product = productMap.get(row.productId);
        if (!product)
            return null;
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
    const shipping = (0, shipping_1.shippingCostFor)(subtotal);
    return {
        items,
        summary: {
            itemCount: items.length,
            totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
            selectedQuantity: selected.reduce((sum, item) => sum + item.quantity, 0),
            subtotal,
            shipping,
            total: subtotal + shipping,
            freeShippingRemaining: Math.max(0, shipping_1.FREE_SHIPPING_THRESHOLD - subtotal),
        },
    };
};
exports.getCartView = getCartView;
const addItem = async (userId, input) => {
    const product = await db_1.db.query.productsTable.findFirst({
        where: (0, drizzle_orm_1.eq)(schema_1.productsTable.id, input.productId),
    });
    if (!product || !product.isActive)
        throw new api_error_1.ApiError(404, "Produk tidak tersedia");
    const sizes = (0, format_1.parseJsonArray)(product.sizes);
    if (sizes.length && !sizes.includes(input.size)) {
        throw new api_error_1.ApiError(400, `Ukuran tersedia: ${sizes.join(", ")}`);
    }
    const size = sizes.length ? input.size : "";
    const cart = await (0, exports.ensureCart)(userId);
    const existing = await db_1.db.query.cartItemsTable.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.cartItemsTable.cartId, cart.id), (0, drizzle_orm_1.eq)(schema_1.cartItemsTable.productId, product.id), (0, drizzle_orm_1.eq)(schema_1.cartItemsTable.size, size)),
    });
    const nextQuantity = (existing?.quantity ?? 0) + input.quantity;
    if (nextQuantity > product.stock) {
        throw new api_error_1.ApiError(400, `Stok tersedia hanya ${product.stock} pcs`);
    }
    if (existing) {
        await db_1.db
            .update(schema_1.cartItemsTable)
            .set({ quantity: nextQuantity, selected: true })
            .where((0, drizzle_orm_1.eq)(schema_1.cartItemsTable.id, existing.id));
    }
    else {
        await db_1.db.insert(schema_1.cartItemsTable).values({
            cartId: cart.id,
            productId: product.id,
            quantity: input.quantity,
            size,
            selected: true,
        });
    }
    return (0, exports.getCartView)(userId);
};
exports.addItem = addItem;
const findItem = async (userId, itemId) => {
    const cart = await findCart(userId);
    if (!cart)
        throw new api_error_1.ApiError(404, "Item keranjang tidak ditemukan");
    const item = await db_1.db.query.cartItemsTable.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.cartItemsTable.id, itemId), (0, drizzle_orm_1.eq)(schema_1.cartItemsTable.cartId, cart.id)),
    });
    if (!item)
        throw new api_error_1.ApiError(404, "Item keranjang tidak ditemukan");
    return item;
};
const updateQuantity = async (userId, itemId, quantity) => {
    const item = await findItem(userId, itemId);
    const product = await db_1.db.query.productsTable.findFirst({
        where: (0, drizzle_orm_1.eq)(schema_1.productsTable.id, item.productId),
    });
    if (!product)
        throw new api_error_1.ApiError(404, "Produk tidak ditemukan");
    if (quantity > product.stock) {
        throw new api_error_1.ApiError(400, `Stok tersedia hanya ${product.stock} pcs`);
    }
    await db_1.db.update(schema_1.cartItemsTable).set({ quantity }).where((0, drizzle_orm_1.eq)(schema_1.cartItemsTable.id, item.id));
    return (0, exports.getCartView)(userId);
};
exports.updateQuantity = updateQuantity;
const setSelected = async (userId, itemId, selected) => {
    const item = await findItem(userId, itemId);
    await db_1.db.update(schema_1.cartItemsTable).set({ selected }).where((0, drizzle_orm_1.eq)(schema_1.cartItemsTable.id, item.id));
    return (0, exports.getCartView)(userId);
};
exports.setSelected = setSelected;
const removeItem = async (userId, itemId) => {
    const item = await findItem(userId, itemId);
    await db_1.db.delete(schema_1.cartItemsTable).where((0, drizzle_orm_1.eq)(schema_1.cartItemsTable.id, item.id));
    return (0, exports.getCartView)(userId);
};
exports.removeItem = removeItem;
const clearCart = async (userId) => {
    const cart = await findCart(userId);
    if (!cart)
        return;
    await db_1.db.delete(schema_1.cartItemsTable).where((0, drizzle_orm_1.eq)(schema_1.cartItemsTable.cartId, cart.id));
};
exports.clearCart = clearCart;
