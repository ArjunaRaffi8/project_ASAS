"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostsController = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const db_1 = require("../../config/db");
const schema_1 = require("../../config/schema");
const api_error_1 = require("../../utils/api-error");
const format_1 = require("../../utils/format");
const response_1 = require("../../utils/response");
const publicPostColumns = {
    id: schema_1.postsTable.id,
    title: schema_1.postsTable.title,
    slug: schema_1.postsTable.slug,
    content: schema_1.postsTable.content,
    imageUrl: schema_1.postsTable.imageUrl,
    status: schema_1.postsTable.status,
    createdAt: schema_1.postsTable.createdAt,
    updatedAt: schema_1.postsTable.updatedAt,
    author: {
        id: schema_1.usersTable.id,
        username: schema_1.usersTable.username,
        fullName: schema_1.usersTable.fullName,
    },
};
const ensureUniqueSlug = async (base, excludeId) => {
    const normalized = (0, format_1.slugify)(base) || "post";
    let candidate = normalized;
    let suffix = 2;
    while (true) {
        const conditions = [(0, drizzle_orm_1.eq)(schema_1.postsTable.slug, candidate)];
        if (excludeId !== undefined)
            conditions.push((0, drizzle_orm_1.ne)(schema_1.postsTable.id, excludeId));
        const existing = await db_1.db.query.postsTable.findFirst({
            where: (0, drizzle_orm_1.and)(...conditions),
            columns: { id: true },
        });
        if (!existing)
            return candidate;
        candidate = `${normalized}-${suffix++}`;
    }
};
class PostsController {
    constructor() {
        this.list = async (req, res) => {
            const query = req.query;
            const conditions = [(0, drizzle_orm_1.eq)(schema_1.postsTable.status, "published")];
            if (query.search) {
                const term = `%${query.search.replace(/[\\%_]/g, "\\$&")}%`;
                conditions.push((0, drizzle_orm_1.or)((0, drizzle_orm_1.like)(schema_1.postsTable.title, term), (0, drizzle_orm_1.like)(schema_1.postsTable.content, term)));
            }
            const whereClause = (0, drizzle_orm_1.and)(...conditions);
            const [totalRow] = await db_1.db
                .select({ total: (0, drizzle_orm_1.sql) `count(*)` })
                .from(schema_1.postsTable)
                .where(whereClause);
            const total = Number(totalRow?.total ?? 0);
            const rows = await db_1.db
                .select(publicPostColumns)
                .from(schema_1.postsTable)
                .leftJoin(schema_1.usersTable, (0, drizzle_orm_1.eq)(schema_1.postsTable.userId, schema_1.usersTable.id))
                .where(whereClause)
                .orderBy((0, drizzle_orm_1.desc)(schema_1.postsTable.createdAt), (0, drizzle_orm_1.desc)(schema_1.postsTable.id))
                .limit(query.limit)
                .offset((query.page - 1) * query.limit);
            return (0, response_1.sendSuccess)(res, {
                items: rows,
                meta: {
                    total,
                    page: query.page,
                    limit: query.limit,
                    totalPages: Math.ceil(total / query.limit),
                },
            }, "Posts fetched");
        };
        this.detail = async (req, res) => {
            const { slug } = req.params;
            const row = await db_1.db
                .select(publicPostColumns)
                .from(schema_1.postsTable)
                .leftJoin(schema_1.usersTable, (0, drizzle_orm_1.eq)(schema_1.postsTable.userId, schema_1.usersTable.id))
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.postsTable.slug, slug), (0, drizzle_orm_1.eq)(schema_1.postsTable.status, "published")))
                .limit(1);
            const post = row[0];
            if (!post)
                throw new api_error_1.ApiError(404, "Post tidak ditemukan");
            return (0, response_1.sendSuccess)(res, post, "Post fetched");
        };
        this.create = async (req, res) => {
            const input = req.body;
            const slug = await ensureUniqueSlug(input.title);
            const [inserted] = await db_1.db
                .insert(schema_1.postsTable)
                .values({
                userId: req.user.id,
                title: input.title,
                slug,
                content: input.content,
                imageUrl: input.imageUrl ?? null,
                imagePublicId: input.imagePublicId ?? null,
                status: input.status ?? "published",
            })
                .$returningId();
            const post = await db_1.db.query.postsTable.findFirst({ where: (0, drizzle_orm_1.eq)(schema_1.postsTable.id, inserted.id) });
            return (0, response_1.sendSuccess)(res, post, "Post dibuat", 201);
        };
        this.update = async (req, res) => {
            const { id } = req.params;
            const input = req.body;
            const existing = await db_1.db.query.postsTable.findFirst({ where: (0, drizzle_orm_1.eq)(schema_1.postsTable.id, id) });
            if (!existing)
                throw new api_error_1.ApiError(404, "Post tidak ditemukan");
            const values = {};
            if (input.title !== undefined) {
                values.title = input.title;
                values.slug = await ensureUniqueSlug(input.title, id);
            }
            if (input.content !== undefined)
                values.content = input.content;
            if (input.imageUrl !== undefined)
                values.imageUrl = input.imageUrl;
            if (input.imagePublicId !== undefined)
                values.imagePublicId = input.imagePublicId;
            if (input.status !== undefined)
                values.status = input.status;
            await db_1.db.update(schema_1.postsTable).set(values).where((0, drizzle_orm_1.eq)(schema_1.postsTable.id, id));
            const post = await db_1.db.query.postsTable.findFirst({ where: (0, drizzle_orm_1.eq)(schema_1.postsTable.id, id) });
            return (0, response_1.sendSuccess)(res, post, "Post diperbarui");
        };
        this.remove = async (req, res) => {
            const { id } = req.params;
            const existing = await db_1.db.query.postsTable.findFirst({ where: (0, drizzle_orm_1.eq)(schema_1.postsTable.id, id) });
            if (!existing)
                throw new api_error_1.ApiError(404, "Post tidak ditemukan");
            await db_1.db.delete(schema_1.postsTable).where((0, drizzle_orm_1.eq)(schema_1.postsTable.id, id));
            return (0, response_1.sendSuccess)(res, { id }, "Post dihapus");
        };
    }
}
exports.PostsController = PostsController;
exports.default = new PostsController();
