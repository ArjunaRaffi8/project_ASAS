"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateStock = exports.setCategoryActive = exports.setProductActive = exports.updateProduct = exports.createProduct = exports.listProducts = exports.updateCategory = exports.createCategory = exports.getCategoryBySlug = exports.listCategories = exports.getProductBySlug = exports.getProductById = exports.getCategoryById = exports.presentProduct = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const db_1 = require("../config/db");
const schema_1 = require("../config/schema");
const format_1 = require("../utils/format");
const publicCategory = (category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    imageUrl: category.imageUrl,
    isActive: category.isActive,
});
const presentProduct = (product, category) => ({
    ...product,
    gallery: (0, format_1.parseJsonArray)(product.gallery),
    sizes: (0, format_1.parseJsonArray)(product.sizes),
    category: category ? publicCategory(category) : null,
});
exports.presentProduct = presentProduct;
const getCategoryById = async (id) => db_1.db.query.categoriesTable.findFirst({ where: (0, drizzle_orm_1.eq)(schema_1.categoriesTable.id, id) });
exports.getCategoryById = getCategoryById;
const findCategory = exports.getCategoryById;
const getProductById = async (id, includeInactive = true) => {
    const product = await db_1.db.query.productsTable.findFirst({
        where: (0, drizzle_orm_1.eq)(schema_1.productsTable.id, id),
    });
    if (!product || (!includeInactive && !product.isActive))
        return null;
    return (0, exports.presentProduct)(product, await findCategory(product.categoryId));
};
exports.getProductById = getProductById;
const getProductBySlug = async (slug, includeInactive = false) => {
    const product = await db_1.db.query.productsTable.findFirst({
        where: (0, drizzle_orm_1.eq)(schema_1.productsTable.slug, slug),
    });
    if (!product || (!includeInactive && !product.isActive))
        return null;
    return (0, exports.presentProduct)(product, await findCategory(product.categoryId));
};
exports.getProductBySlug = getProductBySlug;
const listCategories = async (includeInactive = false) => {
    const rows = await db_1.db
        .select()
        .from(schema_1.categoriesTable)
        .where(includeInactive ? undefined : (0, drizzle_orm_1.eq)(schema_1.categoriesTable.isActive, true))
        .orderBy((0, drizzle_orm_1.asc)(schema_1.categoriesTable.name));
    const counts = await db_1.db
        .select({
        categoryId: schema_1.productsTable.categoryId,
        total: (0, drizzle_orm_1.sql) `count(*)`,
    })
        .from(schema_1.productsTable)
        .where((0, drizzle_orm_1.eq)(schema_1.productsTable.isActive, true))
        .groupBy(schema_1.productsTable.categoryId);
    const countMap = new Map(counts.map((item) => [item.categoryId, Number(item.total)]));
    return rows.map((category) => ({
        ...publicCategory(category),
        productCount: countMap.get(category.id) ?? 0,
    }));
};
exports.listCategories = listCategories;
const getCategoryBySlug = async (slug) => db_1.db.query.categoriesTable.findFirst({
    where: (0, drizzle_orm_1.eq)(schema_1.categoriesTable.slug, slug),
});
exports.getCategoryBySlug = getCategoryBySlug;
const createCategory = async (input) => {
    const [inserted] = await db_1.db
        .insert(schema_1.categoriesTable)
        .values({
        name: input.name,
        slug: input.slug ? (0, format_1.slugify)(input.slug) : (0, format_1.slugify)(input.name),
        description: input.description ?? null,
        imageUrl: input.imageUrl ?? null,
        isActive: input.isActive ?? true,
    })
        .$returningId();
    return db_1.db.query.categoriesTable.findFirst({ where: (0, drizzle_orm_1.eq)(schema_1.categoriesTable.id, inserted.id) });
};
exports.createCategory = createCategory;
const updateCategory = async (id, input) => {
    const values = {};
    if (input.name !== undefined)
        values.name = input.name;
    if (input.slug !== undefined)
        values.slug = (0, format_1.slugify)(input.slug);
    if (input.description !== undefined)
        values.description = input.description;
    if (input.imageUrl !== undefined)
        values.imageUrl = input.imageUrl;
    if (input.isActive !== undefined)
        values.isActive = input.isActive;
    await db_1.db.update(schema_1.categoriesTable).set(values).where((0, drizzle_orm_1.eq)(schema_1.categoriesTable.id, id));
    return db_1.db.query.categoriesTable.findFirst({ where: (0, drizzle_orm_1.eq)(schema_1.categoriesTable.id, id) });
};
exports.updateCategory = updateCategory;
const listProducts = async (query) => {
    const conditions = query.includeInactive ? [] : [(0, drizzle_orm_1.eq)(schema_1.productsTable.isActive, true)];
    if (query.category) {
        const category = await (0, exports.getCategoryBySlug)(query.category);
        if (!category) {
            return {
                items: [],
                meta: { total: 0, page: query.page, limit: query.limit, totalPages: 0 },
            };
        }
        conditions.push((0, drizzle_orm_1.eq)(schema_1.productsTable.categoryId, category.id));
    }
    if (query.search) {
        const term = query.search.replace(/[\\%_]/g, "\\$&");
        conditions.push((0, drizzle_orm_1.or)((0, drizzle_orm_1.like)(schema_1.productsTable.name, `%${term}%`), (0, drizzle_orm_1.like)(schema_1.productsTable.description, `%${term}%`)));
    }
    if (query.minPrice !== undefined)
        conditions.push((0, drizzle_orm_1.gte)(schema_1.productsTable.price, query.minPrice));
    if (query.maxPrice !== undefined)
        conditions.push((0, drizzle_orm_1.lte)(schema_1.productsTable.price, query.maxPrice));
    if (query.badge)
        conditions.push((0, drizzle_orm_1.eq)(schema_1.productsTable.badge, query.badge));
    if (query.featured !== undefined)
        conditions.push((0, drizzle_orm_1.eq)(schema_1.productsTable.isFeatured, query.featured));
    const whereClause = (0, drizzle_orm_1.and)(...conditions);
    const [totalRow] = await db_1.db
        .select({ total: (0, drizzle_orm_1.sql) `count(*)` })
        .from(schema_1.productsTable)
        .where(whereClause);
    const total = Number(totalRow?.total ?? 0);
    const orderBy = {
        newest: [(0, drizzle_orm_1.desc)(schema_1.productsTable.createdAt), (0, drizzle_orm_1.desc)(schema_1.productsTable.id)],
        price_asc: [(0, drizzle_orm_1.asc)(schema_1.productsTable.price)],
        price_desc: [(0, drizzle_orm_1.desc)(schema_1.productsTable.price)],
        best: [(0, drizzle_orm_1.desc)(schema_1.productsTable.soldCount), (0, drizzle_orm_1.desc)(schema_1.productsTable.createdAt)],
        name_asc: [(0, drizzle_orm_1.asc)(schema_1.productsTable.name)],
    }[query.sort];
    const rows = await db_1.db
        .select()
        .from(schema_1.productsTable)
        .where(whereClause)
        .orderBy(...orderBy)
        .limit(query.limit)
        .offset((query.page - 1) * query.limit);
    const categories = await db_1.db.select().from(schema_1.categoriesTable);
    const categoryMap = new Map(categories.map((category) => [category.id, category]));
    return {
        items: rows.map((row) => (0, exports.presentProduct)(row, categoryMap.get(row.categoryId))),
        meta: {
            total,
            page: query.page,
            limit: query.limit,
            totalPages: Math.ceil(total / query.limit),
        },
    };
};
exports.listProducts = listProducts;
const normalizeProductInput = (input) => {
    const { gallery, sizes, ...rest } = input;
    const slugSource = input.slug ?? input.name;
    return {
        ...rest,
        ...(slugSource !== undefined ? { slug: (0, format_1.slugify)(slugSource) } : {}),
        ...(gallery !== undefined ? { gallery: gallery ? JSON.stringify(gallery) : null } : {}),
        ...(sizes !== undefined ? { sizes: sizes ? JSON.stringify(sizes) : null } : {}),
    };
};
const createProduct = async (input) => {
    const values = normalizeProductInput(input);
    const [inserted] = await db_1.db
        .insert(schema_1.productsTable)
        .values(values)
        .$returningId();
    return (0, exports.getProductById)(inserted.id);
};
exports.createProduct = createProduct;
const updateProduct = async (id, input) => {
    const values = normalizeProductInput(input);
    await db_1.db.update(schema_1.productsTable).set(values).where((0, drizzle_orm_1.eq)(schema_1.productsTable.id, id));
    return (0, exports.getProductById)(id);
};
exports.updateProduct = updateProduct;
const setProductActive = async (id, isActive) => {
    await db_1.db.update(schema_1.productsTable).set({ isActive }).where((0, drizzle_orm_1.eq)(schema_1.productsTable.id, id));
    return (0, exports.getProductById)(id);
};
exports.setProductActive = setProductActive;
const setCategoryActive = async (id, isActive) => {
    await db_1.db.update(schema_1.categoriesTable).set({ isActive }).where((0, drizzle_orm_1.eq)(schema_1.categoriesTable.id, id));
    return db_1.db.query.categoriesTable.findFirst({ where: (0, drizzle_orm_1.eq)(schema_1.categoriesTable.id, id) });
};
exports.setCategoryActive = setCategoryActive;
const updateStock = async (id, stock) => {
    await db_1.db.update(schema_1.productsTable).set({ stock }).where((0, drizzle_orm_1.eq)(schema_1.productsTable.id, id));
    return (0, exports.getProductById)(id);
};
exports.updateStock = updateStock;
