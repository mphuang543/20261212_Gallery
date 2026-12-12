import { pgTable, uuid, text, timestamp, index, bigint, integer, boolean, jsonb } from "drizzle-orm/pg-core";

// ─────────────────────────────────────────────────────────────────────────────
// SYSTEM TABLE — managed by the scaffold. The Agent MUST NOT redefine or drop
// the auth columns here; it only ADDS business tables below (DESIGN §5.1).
//
// `password_hash` is LOCAL-auth-only. It is deliberately confined to this table
// and to server/_core/auth.ts — it never appears in SessionUser or any tRPC
// output. A future SsoAuthProvider would leave it null and link identities via
// an external-subject column; business tables keep FK'ing users.id regardless,
// so switching auth providers needs no business-schema change.
// ─────────────────────────────────────────────────────────────────────────────
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"), // null for SSO-linked users (future)
  name: text("name"),
  role: text("role").notNull().default("user"), // 'user' | 'assistant' | 'admin'
  // 行政助理的權限清單（見 shared/permissions.ts）；管理者不看這欄，一律全部權限。
  permissions: jsonb("permissions").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// SYSTEM TABLE — managed by the scaffold, written by server/_core/storage.ts.
// The Agent MUST NOT redefine, rename or drop it: `_core` inserts into it, so a
// rename breaks `_core`. Rows are created by storageCommit() AFTER the upload
// landed, with size/contentType read back from object storage — never from the
// client — so a row cannot point at an object that does not exist AT COMMIT TIME.
//
// That guarantee can still go stale: the platform's owner-facing storage panel
// can delete the underlying object directly. It has no access to this app's
// database, so it cannot (and does not) delete the matching row here. A row
// existing is therefore NOT a guarantee its object still exists — treat a 404
// from `/app-storage/<key>` as an expected, handle-able case in the UI, not a
// bug. `/app-storage/<key>` is also unauthenticated (no session check), so the
// URL itself is the read capability — never store something there that must
// not leak to anyone who obtains the link.
export const files = pgTable(
  "files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Path relative to this app's storage prefix; served at /app-storage/<key>.
    key: text("key").notNull().unique(),
    // Nullable on purpose: a public "contact form with attachment" has no
    // logged-in uploader. set null (not cascade) on user delete — this table is
    // the app's ONLY index of its objects, so deleting the row would
    // permanently lose the ability to find the file.
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),                        // original filename, for display
    size: bigint("size", { mode: "number" }).notNull(),  // bigint: integer caps at ~2.1GB
    contentType: text("content_type"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("files_owner_idx").on(t.ownerId), index("files_created_idx").on(t.createdAt)],
);

// ─────────────────────────────────────────────────────────────────────────────
// BUSINESS TABLES — the Agent writes these. Example below shows the expected
// pattern: FK to users.id, timestamps, an index on the owner column. Replace
// with the app's real domain, then `pnpm db:generate` to emit a migration.
// ─────────────────────────────────────────────────────────────────────────────
// 作品主檔 — 一件作品一列。類別／庫存／上架狀態以 text 儲存並由 shared/gallery.ts
// 的固定清單驗證（小型固定集合，不需要 Postgres enum 的 migration 成本）。
export const artworks = pgTable(
  "artworks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    category: text("category").notNull(), // public_art | watercolor_oil | collectible | woodcarving
    medium: text("medium").notNull(),
    dimensions: text("dimensions").notNull(),
    year: integer("year"),
    edition: text("edition"),
    priceMin: integer("price_min"),
    priceMax: integer("price_max"),
    priceNote: text("price_note"),
    displaySpace: text("display_space"),
    targetBuyer: text("target_buyer"),
    stockStatus: text("stock_status").notNull().default("available"), // available | reserved | sold | commission | archived
    // 現貨數量：木雕等可量產品項使用；單件創作留空（null）。
    stockQuantity: integer("stock_quantity"),
    publishStatus: text("publish_status").notNull().default("draft"), // draft | published
    summary: text("summary").notNull(),
    description: text("description").notNull().default(""), // markdown-lite 長文
    curatorialNote: text("curatorial_note"),
    musicUrl: text("music_url"),
    musicTitle: text("music_title"),
    coverImageUrl: text("cover_image_url"),
    imageUrls: jsonb("image_urls").$type<string[]>().notNull().default([]),
    isFeatured: boolean("is_featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(100),
    isSample: boolean("is_sample").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("artworks_category_idx").on(t.category), index("artworks_publish_idx").on(t.publishStatus)],
);

// 收藏洽詢 — 訪客（含未登入）可新增，只有 admin 能讀取與改狀態。
export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    artworkId: uuid("artwork_id").references(() => artworks.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    intent: text("intent").notNull().default("collect"), // collect | price | commission | visit | public_art
    message: text("message").notNull(),
    status: text("status").notNull().default("new"), // new | contacted | closed
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("inquiries_status_idx").on(t.status), index("inquiries_artwork_idx").on(t.artworkId)],
);

// 潛力買家名單 — 只有 admin 能讀寫。用來追蹤公共藝術標案單位、建商、收藏家、通路等開發進度。
export const buyers = pgTable(
  "buyers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(), // 單位或個人名稱
    contactPerson: text("contact_person"), // 聯絡窗口
    buyerType: text("buyer_type").notNull().default("other"), // 見 shared/buyers.ts BUYER_TYPE_KEYS
    interestedCategories: jsonb("interested_categories").$type<string[]>().notNull().default([]),
    status: text("status").notNull().default("prospect"), // prospect | contacted | negotiating | won | lost
    email: text("email"),
    phone: text("phone"),
    region: text("region"), // 地區
    source: text("source"), // 來源：標案公告、藝博會、介紹、網站洽詢…
    budgetNote: text("budget_note"), // 預算或規模
    notes: text("notes"), // 聯繫紀錄與備註
    nextFollowUp: text("next_follow_up"), // 下次跟進日期 YYYY-MM-DD
    sourceInquiryId: uuid("source_inquiry_id").references(() => inquiries.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("buyers_status_idx").on(t.status), index("buyers_type_idx").on(t.buyerType)],
);
