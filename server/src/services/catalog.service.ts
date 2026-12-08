import { and, asc, desc, eq, gte, like, lte, or, sql } from "drizzle-orm";
import { db } from "../config/db";
import { categoriesTable, productsTable } from "../config/schema";
import { parseJsonArray, slugify } from "../utils/format";
import type { productQuerySchema } from "../validations/catalog.validations";
import type { z } from "zod";

type ProductQuery = z.infer<typeof productQuerySchema>;
type CategoryInput = Partial<typeof categoriesTable.$inferInsert>;
type ProductInput = Partial<Omit<typeof productsTable.$inferInsert, "gallery" | "sizes">> & {
  gallery?: string[] | null;
  sizes?: string[] | null;
};

const publicCategory = (category: typeof categoriesTable.$inferSelect) => ({
  id: category.id,
  name: category.name,
  slug: category.slug,
  description: category.description,
  imageUrl: category.imageUrl,
  isActive: category.isActive,
});

export const presentProduct = (
  product: typeof productsTable.$inferSelect,
  category?: typeof categoriesTable.$inferSelect | null,
) => ({
  ...product,
  gallery: parseJsonArray(product.gallery),
  sizes: parseJsonArray(product.sizes),
  category: category ? publicCategory(category) : null,
});

export const getCategoryById = async (id: number) =>
  db.query.categoriesTable.findFirst({ where: eq(categoriesTable.id, id) });

const findCategory = getCategoryById;

export const getProductById = async (id: number, includeInactive = true) => {
  const product = await db.query.productsTable.findFirst({
    where: eq(productsTable.id, id),
  });
  if (!product || (!includeInactive && !product.isActive)) return null;
  return presentProduct(product, await findCategory(product.categoryId));
};

export const getProductBySlug = async (slug: string, includeInactive = false) => {
  const product = await db.query.productsTable.findFirst({
    where: eq(productsTable.slug, slug),
  });
  if (!product || (!includeInactive && !product.isActive)) return null;
  return presentProduct(product, await findCategory(product.categoryId));
};

export const listCategories = async (includeInactive = false) => {
  const rows = await db
    .select()
    .from(categoriesTable)
    .where(includeInactive ? undefined : eq(categoriesTable.isActive, true))
    .orderBy(asc(categoriesTable.name));

  const counts = await db
    .select({
      categoryId: productsTable.categoryId,
      total: sql<number>`count(*)`,
    })
    .from(productsTable)
    .where(eq(productsTable.isActive, true))
    .groupBy(productsTable.categoryId);

  const countMap = new Map(counts.map((item) => [item.categoryId, Number(item.total)]));
  return rows.map((category) => ({
    ...publicCategory(category),
    productCount: countMap.get(category.id) ?? 0,
  }));
};

export const getCategoryBySlug = async (slug: string) =>
  db.query.categoriesTable.findFirst({
    where: eq(categoriesTable.slug, slug),
  });

export const createCategory = async (input: CategoryInput) => {
  const [inserted] = await db
    .insert(categoriesTable)
    .values({
      name: input.name!,
      slug: input.slug ? slugify(input.slug) : slugify(input.name!),
      description: input.description ?? null,
      imageUrl: input.imageUrl ?? null,
      isActive: input.isActive ?? true,
    })
    .$returningId();

  return db.query.categoriesTable.findFirst({ where: eq(categoriesTable.id, inserted.id) });
};

export const updateCategory = async (id: number, input: CategoryInput) => {
  const values: Partial<typeof categoriesTable.$inferInsert> = {};
  if (input.name !== undefined) values.name = input.name;
  if (input.slug !== undefined) values.slug = slugify(input.slug);
  if (input.description !== undefined) values.description = input.description;
  if (input.imageUrl !== undefined) values.imageUrl = input.imageUrl;
  if (input.isActive !== undefined) values.isActive = input.isActive;

  await db.update(categoriesTable).set(values).where(eq(categoriesTable.id, id));
  return db.query.categoriesTable.findFirst({ where: eq(categoriesTable.id, id) });
};

export const listProducts = async (query: ProductQuery) => {
  const conditions = query.includeInactive ? [] : [eq(productsTable.isActive, true)];

  if (query.category) {
    const category = await getCategoryBySlug(query.category);
    if (!category) {
      return {
        items: [],
        meta: { total: 0, page: query.page, limit: query.limit, totalPages: 0 },
      };
    }
    conditions.push(eq(productsTable.categoryId, category.id));
  }

  if (query.search) {
    const term = query.search.replace(/[\\%_]/g, "\\$&");
    conditions.push(
      or(
        like(productsTable.name, `%${term}%`),
        like(productsTable.description, `%${term}%`),
      )!,
    );
  }

  if (query.minPrice !== undefined) conditions.push(gte(productsTable.price, query.minPrice));
  if (query.maxPrice !== undefined) conditions.push(lte(productsTable.price, query.maxPrice));
  if (query.badge) conditions.push(eq(productsTable.badge, query.badge));
  if (query.featured !== undefined) conditions.push(eq(productsTable.isFeatured, query.featured));

  const whereClause = and(...conditions);
  const [totalRow] = await db
    .select({ total: sql<number>`count(*)` })
    .from(productsTable)
    .where(whereClause);
  const total = Number(totalRow?.total ?? 0);

  const orderBy = {
    newest: [desc(productsTable.createdAt), desc(productsTable.id)],
    price_asc: [asc(productsTable.price)],
    price_desc: [desc(productsTable.price)],
    best: [desc(productsTable.soldCount), desc(productsTable.createdAt)],
    name_asc: [asc(productsTable.name)],
  }[query.sort];

  const rows = await db
    .select()
    .from(productsTable)
    .where(whereClause)
    .orderBy(...orderBy)
    .limit(query.limit)
    .offset((query.page - 1) * query.limit);

  const categories = await db.select().from(categoriesTable);
  const categoryMap = new Map(categories.map((category) => [category.id, category]));

  return {
    items: rows.map((row) => presentProduct(row, categoryMap.get(row.categoryId))),
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};

const normalizeProductInput = (input: ProductInput) => {
  const { gallery, sizes, ...rest } = input;
  const slugSource = input.slug ?? input.name;
  return {
    ...rest,
    ...(slugSource !== undefined ? { slug: slugify(slugSource) } : {}),
    ...(gallery !== undefined ? { gallery: gallery ? JSON.stringify(gallery) : null } : {}),
    ...(sizes !== undefined ? { sizes: sizes ? JSON.stringify(sizes) : null } : {}),
  };
};

export const createProduct = async (input: ProductInput) => {
  const values = normalizeProductInput(input);
  const [inserted] = await db
    .insert(productsTable)
    .values(values as typeof productsTable.$inferInsert)
    .$returningId();
  return getProductById(inserted.id);
};

export const updateProduct = async (id: number, input: ProductInput) => {
  const values = normalizeProductInput(input);
  await db.update(productsTable).set(values).where(eq(productsTable.id, id));
  return getProductById(id);
};

export const setProductActive = async (id: number, isActive: boolean) => {
  await db.update(productsTable).set({ isActive }).where(eq(productsTable.id, id));
  return getProductById(id);
};

export const setCategoryActive = async (id: number, isActive: boolean) => {
  await db.update(categoriesTable).set({ isActive }).where(eq(categoriesTable.id, id));
  return db.query.categoriesTable.findFirst({ where: eq(categoriesTable.id, id) });
};

export const updateStock = async (id: number, stock: number) => {
  await db.update(productsTable).set({ stock }).where(eq(productsTable.id, id));
  return getProductById(id);
};
