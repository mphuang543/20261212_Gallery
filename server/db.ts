// ── AGENT-OWNED: 畫廊的資料存取 ──────────────────────────────────────────────
// 公開端只讀「已發布」的作品；後台可讀全部。查詢都放在這裡，router 保持薄。
import { and, asc, desc, eq, ilike, inArray, or, sql, ne } from "drizzle-orm";
import { db } from "./_core/db";
import { artworks, inquiries, users } from "../drizzle/schema";
import type { CategoryKey, PublishKey, StockKey } from "../shared/gallery";

export type ArtworkRow = typeof artworks.$inferSelect;
export type ArtworkInsert = typeof artworks.$inferInsert;
export type InquiryRow = typeof inquiries.$inferSelect;

// ── 作品：公開端 ────────────────────────────────────────────────────────────

/** 網站可見的作品：已發布，且不是「已下架」。下架的仍留給後台。 */
export async function listPublishedArtworks(category?: CategoryKey) {
  const where = category
    ? and(eq(artworks.publishStatus, "published"), eq(artworks.category, category), ne(artworks.stockStatus, "archived"))
    : and(eq(artworks.publishStatus, "published"), ne(artworks.stockStatus, "archived"));
  return db
    .select()
    .from(artworks)
    .where(where)
    .orderBy(asc(artworks.sortOrder), desc(artworks.createdAt))
    .limit(300);
}

export async function getPublishedArtworkBySlug(slug: string) {
  const [row] = await db
    .select()
    .from(artworks)
    .where(and(eq(artworks.slug, slug), eq(artworks.publishStatus, "published")))
    .limit(1);
  return row ?? null;
}

/** 同類別的其他作品（作品頁下方的推薦），不含自己。 */
export async function listRelatedArtworks(category: string, excludeId: string, limit = 3) {
  return db
    .select()
    .from(artworks)
    .where(
      and(
        eq(artworks.category, category),
        eq(artworks.publishStatus, "published"),
        ne(artworks.id, excludeId),
        ne(artworks.stockStatus, "archived"),
      ),
    )
    .orderBy(asc(artworks.sortOrder))
    .limit(limit);
}

// ── 作品：後台 ──────────────────────────────────────────────────────────────

export interface AdminFilters {
  search?: string;
  category?: CategoryKey;
  stockStatus?: StockKey;
  publishStatus?: PublishKey;
}

export async function listAdminArtworks(filters: AdminFilters = {}) {
  const conditions = [];
  if (filters.search) {
    const like = `%${filters.search}%`;
    conditions.push(
      or(
        ilike(artworks.title, like),
        ilike(artworks.subtitle, like),
        ilike(artworks.medium, like),
        ilike(artworks.summary, like),
        ilike(artworks.slug, like),
      ),
    );
  }
  if (filters.category) conditions.push(eq(artworks.category, filters.category));
  if (filters.stockStatus) conditions.push(eq(artworks.stockStatus, filters.stockStatus));
  if (filters.publishStatus) conditions.push(eq(artworks.publishStatus, filters.publishStatus));

  return db
    .select()
    .from(artworks)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(artworks.updatedAt))
    .limit(500);
}

export async function getArtworkById(id: string) {
  const [row] = await db.select().from(artworks).where(eq(artworks.id, id)).limit(1);
  return row ?? null;
}

/** slug 已被別人用掉時，補上隨機碼。 */
export async function ensureUniqueSlug(base: string, excludeId?: string) {
  const rows = await db
    .select({ slug: artworks.slug })
    .from(artworks)
    .where(excludeId ? ne(artworks.id, excludeId) : undefined)
    .limit(2000);
  const taken = new Set(rows.map((r) => r.slug));
  if (!taken.has(base)) return base;
  for (let i = 0; i < 40; i++) {
    const candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function createArtwork(input: ArtworkInsert) {
  const [row] = await db.insert(artworks).values(input).returning();
  return row;
}

export async function updateArtwork(id: string, patch: Partial<ArtworkInsert>) {
  const [row] = await db
    .update(artworks)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(artworks.id, id))
    .returning();
  return row ?? null;
}

export async function deleteArtwork(id: string) {
  const [row] = await db.delete(artworks).where(eq(artworks.id, id)).returning({ id: artworks.id });
  return Boolean(row);
}

/** 複製一筆作品：草稿、未發布、標題加「（複本）」。 */
export async function duplicateArtwork(id: string) {
  const source = await getArtworkById(id);
  if (!source) return null;
  const slug = await ensureUniqueSlug(`${source.slug}-copy`);
  const [row] = await db
    .insert(artworks)
    .values({
      ...source,
      id: undefined as unknown as string,
      slug,
      title: `${source.title}（複本）`,
      publishStatus: "draft",
      isFeatured: false,
      isSample: false,
      createdAt: undefined as unknown as Date,
      updatedAt: undefined as unknown as Date,
    })
    .returning();
  return row ?? null;
}

export async function setStockStatus(id: string, stockStatus: StockKey) {
  const [row] = await db
    .update(artworks)
    .set({ stockStatus, updatedAt: new Date() })
    .where(eq(artworks.id, id))
    .returning();
  return row ?? null;
}

/** 後台總覽用的統計：各類別數量、各上架/庫存狀態數量。 */
export async function artworkStats() {
  const byCategory = await db
    .select({ category: artworks.category, count: sql<number>`count(*)::int` })
    .from(artworks)
    .groupBy(artworks.category);
  const byStock = await db
    .select({ stockStatus: artworks.stockStatus, count: sql<number>`count(*)::int` })
    .from(artworks)
    .groupBy(artworks.stockStatus);
  const byPublish = await db
    .select({ publishStatus: artworks.publishStatus, count: sql<number>`count(*)::int` })
    .from(artworks)
    .groupBy(artworks.publishStatus);
  return { byCategory, byStock, byPublish };
}

// ── 洽詢 ────────────────────────────────────────────────────────────────────

export interface InquiryInput {
  artworkId?: string | null;
  name: string;
  email: string;
  phone?: string | null;
  intent: string;
  message: string;
}

export async function createInquiry(input: InquiryInput) {
  const [row] = await db
    .insert(inquiries)
    .values({
      artworkId: input.artworkId ?? null,
      name: input.name,
      email: input.email,
      phone: input.phone ?? null,
      intent: input.intent,
      message: input.message,
      status: "new",
    })
    .returning();
  return row;
}

export async function listInquiries(status?: string) {
  const rows = status
    ? await db.select().from(inquiries).where(eq(inquiries.status, status)).orderBy(desc(inquiries.createdAt)).limit(300)
    : await db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(300);

  const ids = [...new Set(rows.map((r) => r.artworkId).filter((v): v is string => Boolean(v)))];
  const linked = ids.length
    ? await db.select({ id: artworks.id, title: artworks.title, slug: artworks.slug }).from(artworks).where(inArray(artworks.id, ids))
    : [];
  const map = new Map(linked.map((a) => [a.id, a]));
  return rows.map((r) => ({
    ...r,
    artwork: r.artworkId ? map.get(r.artworkId) ?? null : null,
  }));
}

export async function inquiryCounts() {
  const rows = await db
    .select({ status: inquiries.status, count: sql<number>`count(*)::int` })
    .from(inquiries)
    .groupBy(inquiries.status);
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  return { rows, total };
}

export async function setInquiryStatus(id: string, status: string) {
  const [row] = await db.update(inquiries).set({ status }).where(eq(inquiries.id, id)).returning();
  return row ?? null;
}

// ── 第一位註冊者成為 admin ─────────────────────────────────────────────────
/**
 * 只有在「目前沒有任何 admin」時，才把這位使用者升為 admin。
 * 用一個 UPDATE … WHERE NOT EXISTS 完成，兩個同時註冊的人不會都變成 admin。
 * 回傳是否升權成功。
 */
export async function claimFirstAdmin(userId: string) {
  const result = await db.execute(sql`
    UPDATE ${users}
       SET role = 'admin'
     WHERE ${users.id} = ${userId}
       AND NOT EXISTS (SELECT 1 FROM ${users} u2 WHERE u2.role = 'admin')
    RETURNING ${users.id}
  `);
  const rows = (result as unknown as { rows?: unknown[] }).rows ?? [];
  return rows.length > 0;
}

export async function adminExists() {
  const [row] = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin")).limit(1);
  return Boolean(row);
}
