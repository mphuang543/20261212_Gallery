// 潛力買家名單的資料庫查詢（只給 admin 用）。
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "./_core/db";
import { buyers, inquiries } from "../drizzle/schema";

export type BuyerRow = typeof buyers.$inferSelect;
export type BuyerValues = Omit<typeof buyers.$inferInsert, "id" | "createdAt" | "updatedAt">;

export async function listBuyers(filters: { q?: string; type?: string; status?: string; category?: string }) {
  const conds: SQL[] = [];
  if (filters.type) conds.push(eq(buyers.buyerType, filters.type));
  if (filters.status) conds.push(eq(buyers.status, filters.status));
  if (filters.category) {
    conds.push(sql`${buyers.interestedCategories} @> ${JSON.stringify([filters.category])}::jsonb`);
  }
  if (filters.q) {
    const like = `%${filters.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    const text = or(
      ilike(buyers.name, like),
      ilike(buyers.contactPerson, like),
      ilike(buyers.email, like),
      ilike(buyers.region, like),
      ilike(buyers.notes, like),
    );
    if (text) conds.push(text);
  }
  return db
    .select()
    .from(buyers)
    .where(conds.length ? and(...conds) : undefined)
    // 有跟進日期的排前面（越近越前），其餘依更新時間
    .orderBy(sql`${buyers.nextFollowUp} IS NULL`, buyers.nextFollowUp, desc(buyers.updatedAt))
    .limit(500);
}

export async function buyerCounts() {
  const rows = await db
    .select({ status: buyers.status, count: sql<number>`count(*)::int` })
    .from(buyers)
    .groupBy(buyers.status);
  return { rows, total: rows.reduce((s, r) => s + r.count, 0) };
}

export async function getBuyer(id: string) {
  const [row] = await db.select().from(buyers).where(eq(buyers.id, id));
  return row ?? null;
}

export async function createBuyer(values: BuyerValues) {
  const [row] = await db.insert(buyers).values(values).returning();
  return row;
}

export async function updateBuyer(id: string, values: Partial<BuyerValues>) {
  const [row] = await db
    .update(buyers)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(buyers.id, id))
    .returning();
  return row ?? null;
}

export async function deleteBuyer(id: string) {
  const rows = await db.delete(buyers).where(eq(buyers.id, id)).returning({ id: buyers.id });
  return rows.length > 0;
}

export async function getInquiry(id: string) {
  const [row] = await db.select().from(inquiries).where(eq(inquiries.id, id));
  return row ?? null;
}

export async function buyerFromInquiry(inquiryId: string) {
  const [row] = await db.select().from(buyers).where(eq(buyers.sourceInquiryId, inquiryId));
  return row ?? null;
}
