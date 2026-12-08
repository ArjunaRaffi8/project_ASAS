import { and, desc, eq, like, ne, or, sql } from "drizzle-orm";
import { Request, Response } from "express";
import type { z } from "zod";
import { db } from "../../config/db";
import { postsTable, usersTable } from "../../config/schema";
import { ApiError } from "../../utils/api-error";
import { slugify } from "../../utils/format";
import { sendSuccess } from "../../utils/response";
import type {
  createPostSchema,
  idParamSchema,
  postQuerySchema,
  slugParamSchema,
  updatePostSchema,
} from "../../validations/post.validations";

type PostQuery = z.infer<typeof postQuerySchema>;
type CreatePostInput = z.infer<typeof createPostSchema>;
type UpdatePostInput = z.infer<typeof updatePostSchema>;

const publicPostColumns = {
  id: postsTable.id,
  title: postsTable.title,
  slug: postsTable.slug,
  content: postsTable.content,
  imageUrl: postsTable.imageUrl,
  status: postsTable.status,
  createdAt: postsTable.createdAt,
  updatedAt: postsTable.updatedAt,
  author: {
    id: usersTable.id,
    username: usersTable.username,
    fullName: usersTable.fullName,
  },
};

const ensureUniqueSlug = async (base: string, excludeId?: number) => {
  const normalized = slugify(base) || "post";
  let candidate = normalized;
  let suffix = 2;

  while (true) {
    const conditions = [eq(postsTable.slug, candidate)];
    if (excludeId !== undefined) conditions.push(ne(postsTable.id, excludeId));
    const existing = await db.query.postsTable.findFirst({
      where: and(...conditions),
      columns: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${normalized}-${suffix++}`;
  }
};

export class PostsController {
  list = async (req: Request, res: Response) => {
    const query = req.query as unknown as PostQuery;
    const conditions = [eq(postsTable.status, "published")];

    if (query.search) {
      const term = `%${query.search.replace(/[\\%_]/g, "\\$&")}%`;
      conditions.push(or(like(postsTable.title, term), like(postsTable.content, term))!);
    }

    const whereClause = and(...conditions);
    const [totalRow] = await db
      .select({ total: sql<number>`count(*)` })
      .from(postsTable)
      .where(whereClause);
    const total = Number(totalRow?.total ?? 0);

    const rows = await db
      .select(publicPostColumns)
      .from(postsTable)
      .leftJoin(usersTable, eq(postsTable.userId, usersTable.id))
      .where(whereClause)
      .orderBy(desc(postsTable.createdAt), desc(postsTable.id))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit);

    return sendSuccess(
      res,
      {
        items: rows,
        meta: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages: Math.ceil(total / query.limit),
        },
      },
      "Posts fetched",
    );
  };

  detail = async (req: Request, res: Response) => {
    const { slug } = req.params as unknown as z.infer<typeof slugParamSchema>;
    const row = await db
      .select(publicPostColumns)
      .from(postsTable)
      .leftJoin(usersTable, eq(postsTable.userId, usersTable.id))
      .where(and(eq(postsTable.slug, slug), eq(postsTable.status, "published")))
      .limit(1);

    const post = row[0];
    if (!post) throw new ApiError(404, "Post tidak ditemukan");
    return sendSuccess(res, post, "Post fetched");
  };

  create = async (req: Request, res: Response) => {
    const input = req.body as CreatePostInput;
    const slug = await ensureUniqueSlug(input.title);
    const [inserted] = await db
      .insert(postsTable)
      .values({
        userId: req.user!.id,
        title: input.title,
        slug,
        content: input.content,
        imageUrl: input.imageUrl ?? null,
        imagePublicId: input.imagePublicId ?? null,
        status: input.status ?? "published",
      })
      .$returningId();

    const post = await db.query.postsTable.findFirst({ where: eq(postsTable.id, inserted.id) });
    return sendSuccess(res, post, "Post dibuat", 201);
  };

  update = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    const input = req.body as UpdatePostInput;
    const existing = await db.query.postsTable.findFirst({ where: eq(postsTable.id, id) });
    if (!existing) throw new ApiError(404, "Post tidak ditemukan");

    const values: Partial<typeof postsTable.$inferInsert> = {};
    if (input.title !== undefined) {
      values.title = input.title;
      values.slug = await ensureUniqueSlug(input.title, id);
    }
    if (input.content !== undefined) values.content = input.content;
    if (input.imageUrl !== undefined) values.imageUrl = input.imageUrl;
    if (input.imagePublicId !== undefined) values.imagePublicId = input.imagePublicId;
    if (input.status !== undefined) values.status = input.status;

    await db.update(postsTable).set(values).where(eq(postsTable.id, id));
    const post = await db.query.postsTable.findFirst({ where: eq(postsTable.id, id) });
    return sendSuccess(res, post, "Post diperbarui");
  };

  remove = async (req: Request, res: Response) => {
    const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
    const existing = await db.query.postsTable.findFirst({ where: eq(postsTable.id, id) });
    if (!existing) throw new ApiError(404, "Post tidak ditemukan");
    await db.delete(postsTable).where(eq(postsTable.id, id));
    return sendSuccess(res, { id }, "Post dihapus");
  };
}

export default new PostsController();
