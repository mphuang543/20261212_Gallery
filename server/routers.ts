// ── AGENT-OWNED: tRPC API ────────────────────────────────────────────────────
// 三層權限：
//   publicProcedure    任何人（瀏覽作品、送出洽詢、註冊）
//   adminProcedure     只有 role='admin'（帳號與助理管理）
//   staffProcedure / permProcedure(權限)  管理者或被授權的行政助理（作品、洽詢、買家）
// 權限一律在伺服器端檢查，前端只是跟著隱藏按鈕。
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, publicProcedure, adminProcedure, protectedProcedure } from "./_core/trpc";
import { staffProcedure, permProcedure, assertCan } from "./permissions";
import { authProvider, registerLocalUser, AuthError, EmailTakenError } from "./_core/auth";
import { storageCommit, storageDeleteOwned, storageListByOwner, storagePutUrl, StorageError } from "./_core/storage";
import * as q from "./db";
import { writeArtworkCopy, AiNotConfiguredError } from "./services/ai-writer";
import * as bq from "./buyers-db";
import * as team from "./team-db";
import { PERMISSION_KEYS } from "../shared/permissions";
import { BUYER_TYPE_KEYS, BUYER_STATUS_KEYS } from "../shared/buyers";
import {
  CATEGORY_KEYS,
  STOCK_KEYS,
  PUBLISH_KEYS,
  INTENT_KEYS,
  INQUIRY_STATUS_KEYS,
  isCategory,
  isStock,
  isPublish,
  isIntent,
  isInquiryStatus,
  slugifyTitle,
  randomSlugSuffix,
  CATEGORY_MAP,
} from "../shared/gallery";

// ── 共用 zod 片段 ───────────────────────────────────────────────────────────
const categoryEnum = z.enum(CATEGORY_KEYS);
const stockEnum = z.enum(STOCK_KEYS);
const publishEnum = z.enum(PUBLISH_KEYS);
const intentEnum = z.enum(INTENT_KEYS);
const inquiryStatusEnum = z.enum(INQUIRY_STATUS_KEYS);

/** 價格：整數、0–100,000,000（一億元上限，避免亂填導致溢位）。 */
const priceField = z.number().int().min(0).max(100_000_000).nullable().optional();

const artworkInput = z.object({
  title: z.string().trim().min(1, "請填寫作品名稱").max(120),
  subtitle: z.string().trim().max(160).nullable().optional(),
  category: categoryEnum,
  medium: z.string().trim().min(1, "請填寫媒材").max(160),
  dimensions: z.string().trim().min(1, "請填寫尺寸").max(160),
  year: z.number().int().min(1900).max(2100).nullable().optional(),
  edition: z.string().trim().max(120).nullable().optional(),
  priceMin: priceField,
  priceMax: priceField,
  priceNote: z.string().trim().max(300).nullable().optional(),
  displaySpace: z.string().trim().max(300).nullable().optional(),
  targetBuyer: z.string().trim().max(300).nullable().optional(),
  stockStatus: stockEnum.default("available"),
  stockQuantity: z.number().int().min(0).max(1_000_000).nullable().optional(),
  publishStatus: publishEnum.default("draft"),
  summary: z.string().trim().min(1, "請寫一句話短介").max(400),
  description: z.string().max(20_000).default(""),
  curatorialNote: z.string().max(5_000).nullable().optional(),
  musicUrl: z.string().trim().max(600).nullable().optional(),
  musicTitle: z.string().trim().max(160).nullable().optional(),
  coverImageUrl: z.string().trim().max(600).nullable().optional(),
  imageUrls: z.array(z.string().trim().max(600)).max(24).default([]),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(100),
  isSample: z.boolean().default(false),
});

/**
 * 草稿用的寬鬆輸入：只有「作品名稱」是必填。
 * 後台要能「先存草稿、之後再回來補完」，所以草稿不能套用發布時的完整驗證。
 * 其餘欄位一律可空，空字串在寫入前會轉成 null（或空字串給 notNull 的文字欄）。
 */
const artworkDraftInput = z.object({
  title: z.string().trim().min(1, "請填寫作品名稱").max(120),
  subtitle: z.string().trim().max(160).nullable().optional(),
  category: categoryEnum.optional(),
  medium: z.string().trim().max(160).optional(),
  dimensions: z.string().trim().max(160).optional(),
  year: z.number().int().min(1900).max(2100).nullable().optional(),
  edition: z.string().trim().max(120).nullable().optional(),
  priceMin: priceField,
  priceMax: priceField,
  priceNote: z.string().trim().max(300).nullable().optional(),
  displaySpace: z.string().trim().max(300).nullable().optional(),
  targetBuyer: z.string().trim().max(300).nullable().optional(),
  stockStatus: stockEnum.optional(),
  stockQuantity: z.number().int().min(0).max(1_000_000).nullable().optional(),
  publishStatus: publishEnum.optional(),
  summary: z.string().trim().max(400).optional(),
  description: z.string().max(20_000).optional(),
  curatorialNote: z.string().max(5_000).nullable().optional(),
  musicUrl: z.string().trim().max(600).nullable().optional(),
  musicTitle: z.string().trim().max(160).nullable().optional(),
  coverImageUrl: z.string().trim().max(600).nullable().optional(),
  imageUrls: z.array(z.string().trim().max(600)).max(24).optional(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  isSample: z.boolean().optional(),
});

/** 空字串一律存成 null，避免「有值但是空的」造成判斷困難。 */
function nullify<T extends string | null | undefined>(v: T): string | null {
  if (v === null || v === undefined) return null;
  const t = String(v).trim();
  return t === "" ? null : t;
}

// ── Auth ────────────────────────────────────────────────────────────────────
const authRouter = router({
  me: publicProcedure.query(({ ctx }) => ctx.user),

  signup: publicProcedure
    .input(
      z.object({
        email: z.email(),
        password: z.string().min(8, "密碼至少 8 個字元"),
        name: z.string().max(80).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const user = await registerLocalUser(input.email, input.password, input.name);
        // 畫廊的第一位註冊者＝管理者。條件寫在 SQL 裡，兩個人同時註冊也只會有一個成功。
        const promoted = await q.claimFirstAdmin(user.id);
        await authProvider().login(ctx.c, input.email, input.password);
        return { ...user, role: promoted ? "admin" : user.role };
      } catch (e: unknown) {
        if (e instanceof EmailTakenError) throw new TRPCError({ code: "CONFLICT", message: e.message });
        throw e;
      }
    }),

  login: publicProcedure
    .input(z.object({ email: z.email(), password: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await authProvider().login(ctx.c, input.email, input.password);
      } catch (e) {
        if (e instanceof AuthError) throw new TRPCError({ code: "UNAUTHORIZED", message: e.message });
        throw e;
      }
    }),

  logout: publicProcedure.mutation(async ({ ctx }) => {
    await authProvider().logout(ctx.c);
    return { ok: true };
  }),

  /** 後台首頁用：是否已經有管理者（還沒有的話，下一位註冊者會成為管理者）。 */
  adminClaimable: publicProcedure.query(async () => {
    const exists = await q.adminExists();
    return { claimed: exists };
  }),
});

// ── 作品（公開） ────────────────────────────────────────────────────────────
const artworksRouter = router({
  /** 全部已發布作品；可帶類別。 */
  list: publicProcedure
    .input(z.object({ category: categoryEnum.optional() }).optional())
    .query(({ input }) => q.listPublishedArtworks(input?.category)),

  /** 單一作品（詳情頁）。 */
  bySlug: publicProcedure.input(z.object({ slug: z.string().min(1).max(160) })).query(async ({ input }) => {
    const row = await q.getPublishedArtworkBySlug(input.slug);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這件作品，或它已下架。" });
    return row;
  }),

  related: publicProcedure
    .input(z.object({ category: z.string().max(40), excludeId: z.uuid() }))
    .query(({ input }) => q.listRelatedArtworks(input.category, input.excludeId, 3)),

  /** 首頁精選。 */
  featured: publicProcedure.query(async () => {
    const rows = await q.listPublishedArtworks();
    return rows.filter((r) => r.isFeatured).slice(0, 6);
  }),

  /** 首頁與 /works 的類別統計。 */
  counts: publicProcedure.query(async () => {
    const rows = await q.listPublishedArtworks();
    const counts: Record<string, number> = {};
    for (const r of rows) counts[r.category] = (counts[r.category] ?? 0) + 1;
    return { counts, total: rows.length };
  }),
});

// ── 作品（後台 admin） ──────────────────────────────────────────────────────
const adminArtworksRouter = router({
  list: staffProcedure
    .input(
      z
        .object({
          search: z.string().max(120).optional(),
          category: categoryEnum.optional(),
          stockStatus: stockEnum.optional(),
          publishStatus: publishEnum.optional(),
        })
        .optional(),
    )
    .query(({ input }) => q.listAdminArtworks(input ?? {})),

  get: staffProcedure.input(z.object({ id: z.uuid() })).query(async ({ input }) => {
    const row = await q.getArtworkById(input.id);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這件作品。" });
    return row;
  }),

  create: permProcedure("artworks.edit").input(artworkInput).mutation(async ({ ctx, input }) => {
    if (input.publishStatus === "published") assertCan(ctx.user, "artworks.publish", "你沒有發布／下架作品的權限，請存為草稿，由管理者發布。");
    if (input.priceMin != null && input.priceMax != null && input.priceMin > input.priceMax) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "價格下限不可高於上限。" });
    }
    const base = slugifyTitle(input.title) || `work-${randomSlugSuffix()}`;
    const slug = await q.ensureUniqueSlug(base);
    return q.createArtwork({
      ...input,
      slug,
      subtitle: nullify(input.subtitle),
      edition: nullify(input.edition),
      priceNote: nullify(input.priceNote),
      displaySpace: nullify(input.displaySpace),
      targetBuyer: nullify(input.targetBuyer),
      curatorialNote: nullify(input.curatorialNote),
      musicUrl: nullify(input.musicUrl),
      musicTitle: nullify(input.musicTitle),
      coverImageUrl: nullify(input.coverImageUrl),
      priceMin: input.priceMin ?? null,
      priceMax: input.priceMax ?? null,
      year: input.year ?? null,
    });
  }),

  /**
   * 存草稿（新增）。只有作品名稱必填，其餘可空。
   * 若 publishStatus 是 published，則補做發布前的必填檢查 —— 草稿可以殘缺，上架不行。
   */
  createDraft: permProcedure("artworks.edit").input(artworkDraftInput).mutation(async ({ ctx, input }) => {
    const publishing = input.publishStatus === "published";
    if (publishing) assertCan(ctx.user, "artworks.publish", "你沒有發布／下架作品的權限，請存為草稿，由管理者發布。");
    if (publishing) {
      const missing: string[] = [];
      if (!input.category) missing.push("類別");
      if (!input.medium?.trim()) missing.push("媒材");
      if (!input.dimensions?.trim()) missing.push("尺寸");
      if (!input.summary?.trim()) missing.push("一句話短介");
      if (missing.length) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `要發布作品，請先補齊：${missing.join("、")}。`,
        });
      }
    }
    if (input.priceMin != null && input.priceMax != null && input.priceMin > input.priceMax) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "價格下限不可高於上限。" });
    }
    const base = slugifyTitle(input.title) || `work-${randomSlugSuffix()}`;
    const slug = await q.ensureUniqueSlug(base);
    return q.createArtwork({
      slug,
      title: input.title,
      subtitle: nullify(input.subtitle),
      category: input.category ?? "watercolor_oil",
      medium: input.medium?.trim() ?? "",
      dimensions: input.dimensions?.trim() ?? "",
      year: input.year ?? null,
      edition: nullify(input.edition),
      priceMin: input.priceMin ?? null,
      priceMax: input.priceMax ?? null,
      priceNote: nullify(input.priceNote),
      displaySpace: nullify(input.displaySpace),
      targetBuyer: nullify(input.targetBuyer),
      stockStatus: input.stockStatus ?? "available",
      stockQuantity: input.stockQuantity ?? null,
      publishStatus: input.publishStatus ?? "draft",
      summary: input.summary?.trim() ?? "",
      description: input.description ?? "",
      curatorialNote: nullify(input.curatorialNote),
      musicUrl: nullify(input.musicUrl),
      musicTitle: nullify(input.musicTitle),
      coverImageUrl: nullify(input.coverImageUrl),
      imageUrls: input.imageUrls ?? [],
      isFeatured: input.isFeatured ?? false,
      sortOrder: input.sortOrder ?? 100,
      isSample: input.isSample ?? false,
    });
  }),

  /** 存草稿（編輯）。同樣只有作品名稱必填。 */
  updateDraft: permProcedure("artworks.edit")
    .input(z.object({ id: z.uuid(), patch: artworkDraftInput.partial() }))
    .mutation(async ({ ctx, input }) => {
      const current = await q.getArtworkById(input.id);
      if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這件作品。" });
      if (input.patch.publishStatus && input.patch.publishStatus !== current.publishStatus) {
        assertCan(ctx.user, "artworks.publish", "你沒有發布／下架作品的權限，請存為草稿，由管理者發布。");
      }

      const patch = { ...input.patch };
      const nextPublish = patch.publishStatus ?? current.publishStatus;
      if (nextPublish === "published") {
        const merged = { ...current, ...patch };
        const missing: string[] = [];
        if (!merged.category) missing.push("類別");
        if (!merged.medium?.trim()) missing.push("媒材");
        if (!merged.dimensions?.trim()) missing.push("尺寸");
        if (!merged.summary?.trim()) missing.push("一句話短介");
        if (missing.length) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `要發布作品，請先補齊：${missing.join("、")}。`,
          });
        }
      }
      if (patch.priceMin != null && patch.priceMax != null && patch.priceMin > patch.priceMax) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "價格下限不可高於上限。" });
      }

      let slug: string | undefined;
      if (patch.title && patch.title !== current.title) {
        const base = slugifyTitle(patch.title) || current.slug;
        slug = await q.ensureUniqueSlug(base, input.id);
      }

      const row = await q.updateArtwork(input.id, {
        ...patch,
        ...(slug ? { slug } : {}),
        subtitle: patch.subtitle === undefined ? undefined : nullify(patch.subtitle),
        edition: patch.edition === undefined ? undefined : nullify(patch.edition),
        priceNote: patch.priceNote === undefined ? undefined : nullify(patch.priceNote),
        displaySpace: patch.displaySpace === undefined ? undefined : nullify(patch.displaySpace),
        targetBuyer: patch.targetBuyer === undefined ? undefined : nullify(patch.targetBuyer),
        curatorialNote: patch.curatorialNote === undefined ? undefined : nullify(patch.curatorialNote),
        musicUrl: patch.musicUrl === undefined ? undefined : nullify(patch.musicUrl),
        musicTitle: patch.musicTitle === undefined ? undefined : nullify(patch.musicTitle),
        coverImageUrl: patch.coverImageUrl === undefined ? undefined : nullify(patch.coverImageUrl),
      });
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這件作品。" });
      return row;
    }),

  update: permProcedure("artworks.edit")
    .input(z.object({ id: z.uuid(), patch: artworkInput.partial() }))
    .mutation(async ({ ctx, input }) => {
      const current = await q.getArtworkById(input.id);
      if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這件作品。" });
      if (input.patch.publishStatus && input.patch.publishStatus !== current.publishStatus) {
        assertCan(ctx.user, "artworks.publish", "你沒有發布／下架作品的權限，請存為草稿，由管理者發布。");
      }

      const patch = { ...input.patch };
      if (patch.priceMin != null && patch.priceMax != null && patch.priceMin > patch.priceMax) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "價格下限不可高於上限。" });
      }
      // 標題改了才動 slug，並確保不與別件撞號。
      let slug: string | undefined;
      if (patch.title && patch.title !== current.title) {
        const base = slugifyTitle(patch.title) || `${current.slug}`;
        slug = await q.ensureUniqueSlug(base, input.id);
      }
      const row = await q.updateArtwork(input.id, {
        ...patch,
        ...(slug ? { slug } : {}),
        subtitle: patch.subtitle === undefined ? undefined : nullify(patch.subtitle),
        edition: patch.edition === undefined ? undefined : nullify(patch.edition),
        priceNote: patch.priceNote === undefined ? undefined : nullify(patch.priceNote),
        displaySpace: patch.displaySpace === undefined ? undefined : nullify(patch.displaySpace),
        targetBuyer: patch.targetBuyer === undefined ? undefined : nullify(patch.targetBuyer),
        curatorialNote: patch.curatorialNote === undefined ? undefined : nullify(patch.curatorialNote),
        musicUrl: patch.musicUrl === undefined ? undefined : nullify(patch.musicUrl),
        musicTitle: patch.musicTitle === undefined ? undefined : nullify(patch.musicTitle),
        coverImageUrl: patch.coverImageUrl === undefined ? undefined : nullify(patch.coverImageUrl),
      });
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這件作品。" });
      return row;
    }),

  remove: permProcedure("artworks.delete").input(z.object({ id: z.uuid() })).mutation(async ({ input }) => {
    const ok = await q.deleteArtwork(input.id);
    if (!ok) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這件作品。" });
    return { ok: true };
  }),

  duplicate: permProcedure("artworks.edit").input(z.object({ id: z.uuid() })).mutation(async ({ input }) => {
    const row = await q.duplicateArtwork(input.id);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這件作品。" });
    return row;
  }),

  setStock: permProcedure("artworks.edit")
    .input(z.object({ id: z.uuid(), stockStatus: stockEnum }))
    .mutation(async ({ input }) => {
      const row = await q.setStockStatus(input.id, input.stockStatus);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這件作品。" });
      return row;
    }),

  stats: staffProcedure.query(() => q.artworkStats()),
});

// ── 洽詢 ────────────────────────────────────────────────────────────────────
const inquiriesRouter = router({
  /** 訪客送出洽詢（不需要登入）。只寫入，不讀取。 */
  create: publicProcedure
    .input(
      z.object({
        artworkId: z.uuid().nullable().optional(),
        name: z.string().trim().min(1, "請填寫姓名或單位").max(120),
        email: z.email("請填寫有效的 email"),
        phone: z.string().trim().max(40).nullable().optional(),
        intent: intentEnum.default("collect"),
        message: z.string().trim().min(5, "請多寫幾個字，讓我們知道怎麼幫您").max(4000),
      }),
    )
    .mutation(async ({ input }) => {
      const row = await q.createInquiry({
        artworkId: input.artworkId ?? null,
        name: input.name,
        email: input.email,
        phone: nullify(input.phone),
        intent: input.intent,
        message: input.message,
      });
      // 只回 id：不讓匿名訪客透過回應讀到別人的資料。
      return { id: row.id, ok: true };
    }),

  list: permProcedure("inquiries")
    .input(z.object({ status: inquiryStatusEnum.optional() }).optional())
    .query(({ input }) => q.listInquiries(input?.status)),

  counts: permProcedure("inquiries").query(() => q.inquiryCounts()),

  setStatus: permProcedure("inquiries")
    .input(z.object({ id: z.uuid(), status: inquiryStatusEnum }))
    .mutation(async ({ input }) => {
      const row = await q.setInquiryStatus(input.id, input.status);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這筆洽詢。" });
      return row;
    }),
});

// ── 檔案上傳（頭像/圖片輔助；作品圖以網址填入，這裡備而不用） ────────────────
export function sanitizeBasename(name: string): string {
  const last = name.split(/[/\\]/).pop() ?? "";
  const dot = last.lastIndexOf(".");
  const rawStem = dot > 0 ? last.slice(0, dot) : last;
  const rawExt = dot > 0 ? last.slice(dot + 1) : "";
  const stem = rawStem.replace(/[^A-Za-z0-9._-]/g, "").replace(/^\.+/, "") || "upload";
  const ext = rawExt.replace(/[^A-Za-z0-9]/g, "").slice(0, 10);
  return ext ? `${stem}.${ext}` : stem;
}

const filesRouter = router({
  uploadUrl: protectedProcedure
    .input(z.object({ name: z.string().min(1).max(200), contentType: z.string().min(1).max(120) }))
    .mutation(async ({ ctx, input }) => {
      const key = `${crypto.randomUUID()}-${sanitizeBasename(input.name)}`;
      try {
        const { uploadUrl, publicPath } = await storagePutUrl(key, input.contentType, { ownerId: ctx.user.id });
        return { key, uploadUrl, publicPath };
      } catch (e) {
        if (e instanceof StorageError && e.code === "failed") {
          throw new TRPCError({ code: "BAD_REQUEST", message: "這個檔案格式不被接受（可用：png / jpeg / webp / avif / mp3 / wav）。" });
        }
        throw e;
      }
    }),

  commit: protectedProcedure
    .input(z.object({ key: z.string().min(1).max(300), name: z.string().min(1).max(200) }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await storageCommit(input.key, { ownerId: ctx.user.id, name: input.name });
      } catch (e) {
        if (e instanceof StorageError && e.code === "not_found") {
          throw new TRPCError({ code: "NOT_FOUND", message: "找不到上傳的檔案，請重新上傳。" });
        }
        if (e instanceof StorageError && e.code === "forbidden") {
          throw new TRPCError({ code: "FORBIDDEN", message: "這個檔案屬於其他人。" });
        }
        throw e;
      }
    }),

  list: protectedProcedure.query(({ ctx }) => storageListByOwner(ctx.user.id)),

  remove: protectedProcedure.input(z.object({ key: z.string().min(1).max(300) })).mutation(async ({ ctx, input }) => {
    try {
      return await storageDeleteOwned(ctx.user.id, input.key);
    } catch (e) {
      if (e instanceof StorageError && e.code === "forbidden") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "檔案路徑不正確。" });
      }
      throw e;
    }
  }),
});

// ── 潛力買家名單（後台 admin）────────────────────────────────────────────────
const optText = (max: number) => z.string().trim().max(max).nullable().optional();
const buyerInput = z.object({
  name: z.string().trim().min(1, "請填寫單位或姓名").max(160),
  contactPerson: optText(120),
  buyerType: z.enum(BUYER_TYPE_KEYS).default("other"),
  interestedCategories: z.array(categoryEnum).max(4).default([]),
  status: z.enum(BUYER_STATUS_KEYS).default("prospect"),
  email: optText(200),
  phone: optText(60),
  region: optText(80),
  source: optText(200),
  budgetNote: optText(300),
  notes: optText(10_000),
  nextFollowUp: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式應為 YYYY-MM-DD")
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
});

function buyerValues(input: z.infer<typeof buyerInput>) {
  return {
    name: input.name,
    contactPerson: nullify(input.contactPerson),
    buyerType: input.buyerType,
    interestedCategories: [...new Set(input.interestedCategories)],
    status: input.status,
    email: nullify(input.email),
    phone: nullify(input.phone),
    region: nullify(input.region),
    source: nullify(input.source),
    budgetNote: nullify(input.budgetNote),
    notes: nullify(input.notes),
    nextFollowUp: input.nextFollowUp ?? null,
  };
}

const buyersRouter = router({
  list: permProcedure("buyers")
    .input(
      z
        .object({
          q: z.string().trim().max(100).optional(),
          type: z.enum(BUYER_TYPE_KEYS).optional(),
          status: z.enum(BUYER_STATUS_KEYS).optional(),
          category: categoryEnum.optional(),
        })
        .default({}),
    )
    .query(({ input }) => bq.listBuyers(input)),

  counts: permProcedure("buyers").query(() => bq.buyerCounts()),

  create: permProcedure("buyers").input(buyerInput).mutation(({ input }) => bq.createBuyer(buyerValues(input))),

  update: permProcedure("buyers")
    .input(z.object({ id: z.uuid(), data: buyerInput }))
    .mutation(async ({ input }) => {
      const row = await bq.updateBuyer(input.id, buyerValues(input.data));
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這位買家。" });
      return row;
    }),

  remove: permProcedure("buyers.delete").input(z.object({ id: z.uuid() })).mutation(({ input }) => bq.deleteBuyer(input.id)),

  /** 把一筆網站洽詢轉成買家名單（同一筆洽詢只會建立一次）。 */
  fromInquiry: permProcedure("buyers").input(z.object({ inquiryId: z.uuid() })).mutation(async ({ input }) => {
    const existing = await bq.buyerFromInquiry(input.inquiryId);
    if (existing) return { buyer: existing, created: false };
    const inq = await bq.getInquiry(input.inquiryId);
    if (!inq) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這筆洽詢。" });
    const artwork = inq.artworkId ? await q.getArtworkById(inq.artworkId) : null;
    const buyer = await bq.createBuyer({
      name: inq.name,
      buyerType: inq.intent === "public_art" ? "developer" : "individual",
      interestedCategories: artwork ? [artwork.category] : inq.intent === "public_art" ? ["public_art"] : [],
      status: "contacted",
      email: inq.email,
      phone: inq.phone,
      source: "網站洽詢",
      notes: `${new Date(inq.createdAt).toLocaleDateString("zh-TW")} 網站洽詢${artwork ? `《${artwork.title}》` : ""}：\n${inq.message}`,
      sourceInquiryId: inq.id,
    });
    return { buyer, created: true };
  }),
});

// ── 團隊：行政助理帳號與權限（只有最高管理者）──────────────────────────────────
const permsInput = z.array(z.enum(PERMISSION_KEYS)).max(PERMISSION_KEYS.length);

const teamRouter = router({
  list: adminProcedure.query(() => team.listAccounts()),

  /** 由管理者直接建立一個行政助理帳號（助理用這組 email／密碼登入）。 */
  createAssistant: adminProcedure
    .input(
      z.object({
        email: z.email("請輸入正確的 email"),
        name: z.string().trim().max(80).optional(),
        password: z.string().min(8, "密碼至少 8 個字元"),
        permissions: permsInput,
      }),
    )
    .mutation(async ({ input }) => {
      try {
        const user = await registerLocalUser(input.email, input.password, input.name);
        const row = await team.setRoleAndPermissions(user.id, "assistant", [...new Set(input.permissions)]);
        if (!row) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "建立助理失敗，請再試一次。" });
        return row;
      } catch (e: unknown) {
        if (e instanceof EmailTakenError) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "這個 email 已經註冊過。若是一般會員，可以在下方名單把他設為行政助理。",
          });
        }
        throw e;
      }
    }),

  /** 調整角色（助理 ↔ 一般會員）與助理權限。管理者帳號（包括自己）不能被修改。 */
  update: adminProcedure
    .input(z.object({ id: z.uuid(), role: z.enum(["assistant", "user"]), permissions: permsInput }))
    .mutation(async ({ input }) => {
      const target = await team.getAccount(input.id);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這個帳號。" });
      if (target.role === "admin") throw new TRPCError({ code: "FORBIDDEN", message: "最高管理者的權限不能修改。" });
      const row = await team.setRoleAndPermissions(input.id, input.role, [...new Set(input.permissions)]);
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這個帳號。" });
      return row;
    }),

  resetPassword: adminProcedure
    .input(z.object({ id: z.uuid(), password: z.string().min(8, "密碼至少 8 個字元") }))
    .mutation(async ({ input }) => {
      const ok = await team.resetAssistantPassword(input.id, input.password);
      if (!ok) throw new TRPCError({ code: "BAD_REQUEST", message: "只能重設行政助理的密碼。" });
      return { ok: true };
    }),
});

// ── AI 文案（後台 admin）────────────────────────────────────────────────────
const aiRouter = router({
  /** 是否已設定 AI 金鑰（後台用來決定按鈕可不可以按）。 */
  status: permProcedure("artworks.edit").query(() => ({ configured: !!process.env.ANTHROPIC_API_KEY })),

  /** 依作品資料產生短介、描述長文、策展筆記與配樂建議。不會直接存檔，由後台填入表單後再儲存。 */
  writeCopy: permProcedure("artworks.edit")
    .input(
      z.object({
        title: z.string().trim().min(1, "請先填寫作品名稱").max(120),
        subtitle: z.string().trim().max(160).nullable().optional(),
        category: categoryEnum,
        medium: z.string().trim().max(160).nullable().optional(),
        dimensions: z.string().trim().max(160).nullable().optional(),
        year: z.number().int().min(1900).max(2100).nullable().optional(),
        edition: z.string().trim().max(120).nullable().optional(),
        displaySpace: z.string().trim().max(300).nullable().optional(),
        targetBuyer: z.string().trim().max(300).nullable().optional(),
        coverImageUrl: z.string().trim().max(600).nullable().optional(),
        notes: z.string().trim().max(2000).nullable().optional(),
        tone: z.enum(["poetic", "professional", "warm"]).default("poetic"),
      }),
    )
    .mutation(async ({ input }) => {
      try {
        return await writeArtworkCopy({ ...input, categoryLabel: CATEGORY_MAP[input.category].name });
      } catch (e) {
        if (e instanceof AiNotConfiguredError) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: e.message });
        }
        console.error("[ai.writeCopy]", e);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: e instanceof Error && e.message.startsWith("AI") ? e.message : "AI 文案產生失敗，請稍後再試一次。",
        });
      }
    }),
});

export const appRouter = router({
  auth: authRouter,
  artworks: artworksRouter,
  admin: router({ artworks: adminArtworksRouter }),
  inquiries: inquiriesRouter,
  files: filesRouter,
  ai: aiRouter,
  buyers: buyersRouter,
  team: teamRouter,
});

export type AppRouter = typeof appRouter;

// 讓「字串 → 已驗證的列舉」在 router 之外也好用（避免匯入路徑四散）。
export { isCategory, isStock, isPublish, isIntent, isInquiryStatus };
