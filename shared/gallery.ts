// 畫廊的固定分類與對照表 —— 前端與後端共用，避免兩邊各寫一份字串。

export const CATEGORY_KEYS = ["public_art", "watercolor_oil", "collectible", "woodcarving"] as const;
export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export interface CategoryMeta {
  key: CategoryKey;
  no: string;
  name: string;
  en: string;
  /** 首頁與作品頁的一句話定位 */
  tagline: string;
  /** 較長的說明，用於分區開頭 */
  blurb: string;
  audience: string;
  scale: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    key: "public_art",
    no: "01",
    name: "公共藝術",
    en: "Public Art",
    tagline: "石頭、鋼鐵與地景，尺度以一座廣場計算",
    blurb:
      "政府標案與大樓建案的公共藝術，從石材雕塑、鋼鐵構件到整片造景布置。作品依基地條件重新丈量，含結構技師簽證、吊裝與後續維護計畫。",
    audience: "政府機關、建設公司、開發商、企業總部",
    scale: "300 cm 以上，或整體景觀配置",
  },
  {
    key: "watercolor_oil",
    no: "02",
    name: "水彩・油畫",
    en: "Watercolour & Oil",
    tagline: "小尺寸進家門，大尺寸進大廳",
    blurb:
      "同一雙手畫出的兩個尺度：小尺寸是給個人的日常陪伴，大尺寸為大樓展示廳而生。水彩留在紙上的水痕，油畫留在布上的堆疊，都不修飾。",
    audience: "個人收藏、企業大廳、建案公設",
    scale: "小尺寸 30–60 cm；大尺寸 150 cm 以上",
  },
  {
    key: "collectible",
    no: "03",
    name: "藝術收藏品",
    en: "Collectibles",
    tagline: "小尺寸、高單價、不可複製的那一件",
    blurb:
      "為收藏家而作。尺寸不大，卻是最費工的一批：礦物顏料、金箔、青銅，每一件都只有一件。附藝術家親簽的典藏保證書。",
    audience: "藝術收藏家、私人美術館、企業典藏",
    scale: "20–45 cm，單件原作",
  },
  {
    key: "woodcarving",
    no: "04",
    name: "木雕",
    en: "Woodcarving",
    tagline: "以量支撐畫廊，讓創作不必妥協",
    blurb:
      "畫廊的現金流支柱。以工作室的餘料與量產工序製成的木雕家飾，單價平實、可批量供應，也讓上面的三條線能繼續走下去。",
    audience: "禮品通路、家居選品店、企業贈禮、一般消費者",
    scale: "15–40 cm，可批量供應",
  },
];

export const CATEGORY_MAP: Record<CategoryKey, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c]),
) as Record<CategoryKey, CategoryMeta>;

export function isCategory(v: unknown): v is CategoryKey {
  return typeof v === "string" && (CATEGORY_KEYS as readonly string[]).includes(v);
}

export function categoryName(key: string): string {
  return CATEGORY_MAP[key as CategoryKey]?.name ?? key;
}

// ── 庫存狀態 ────────────────────────────────────────────────────────────────
export const STOCK_KEYS = ["available", "reserved", "sold", "commission", "archived"] as const;
export type StockKey = (typeof STOCK_KEYS)[number];

export const STOCK: Record<StockKey, { label: string; hint: string; tone: "open" | "hold" | "closed" | "order" | "off" }> = {
  available: { label: "可洽詢", hint: "可公開展示，接受收藏洽詢", tone: "open" },
  reserved: { label: "洽談中", hint: "已有買家洽談，仍可登記候補", tone: "hold" },
  sold: { label: "已收藏", hint: "已售出，留在網站作為作品紀錄", tone: "closed" },
  commission: { label: "可訂製", hint: "原作已不在，但可依需求重新製作", tone: "order" },
  archived: { label: "已下架", hint: "不在網站公開展示", tone: "off" },
};

export function isStock(v: unknown): v is StockKey {
  return typeof v === "string" && (STOCK_KEYS as readonly string[]).includes(v);
}

export function stockLabel(v: string): string {
  return STOCK[v as StockKey]?.label ?? v;
}

// ── 上架狀態（草稿 / 已發布） ────────────────────────────────────────────────
export const PUBLISH_KEYS = ["draft", "published"] as const;
export type PublishKey = (typeof PUBLISH_KEYS)[number];

export function isPublish(v: unknown): v is PublishKey {
  return typeof v === "string" && (PUBLISH_KEYS as readonly string[]).includes(v);
}

export function publishLabel(v: string): string {
  return v === "published" ? "已發布" : "草稿";
}

// ── 洽詢 ────────────────────────────────────────────────────────────────────
export const INTENT_KEYS = ["collect", "price", "commission", "visit", "public_art"] as const;
export type IntentKey = (typeof INTENT_KEYS)[number];

export const INTENTS: Record<IntentKey, string> = {
  collect: "收藏洽詢",
  price: "詢問價格",
  commission: "訂製討論",
  visit: "預約看作品",
  public_art: "公共藝術專案",
};

export function isIntent(v: unknown): v is IntentKey {
  return typeof v === "string" && (INTENT_KEYS as readonly string[]).includes(v);
}

export const INQUIRY_STATUS_KEYS = ["new", "contacted", "closed"] as const;
export type InquiryStatusKey = (typeof INQUIRY_STATUS_KEYS)[number];

export const INQUIRY_STATUS: Record<InquiryStatusKey, string> = {
  new: "新進",
  contacted: "已聯繫",
  closed: "已結案",
};

export function isInquiryStatus(v: unknown): v is InquiryStatusKey {
  return typeof v === "string" && (INQUIRY_STATUS_KEYS as readonly string[]).includes(v);
}

// ── 價格顯示 ────────────────────────────────────────────────────────────────
/** 新台幣整數 → 「NT$ 180,000」。0 或 null 回空字串。 */
export function formatMoney(v: number | null | undefined): string {
  if (v === null || v === undefined || v === 0) return "";
  return `NT$ ${v.toLocaleString("en-US")}`;
}

/** 價格區間：min 與 max 相同時只顯示一個數字；都沒有時回「專案報價」。 */
export function formatPriceRange(
  min: number | null | undefined,
  max: number | null | undefined,
  note?: string | null,
): string {
  if (!min && !max) return note?.trim() || "專案報價";
  if (min && max && min !== max) return `${formatMoney(min)} – ${formatMoney(max).replace("NT$ ", "")}`;
  return formatMoney(min || max);
}

// ── 網址代稱 ────────────────────────────────────────────────────────────────
/** 標題轉網址：保留英數，其餘轉連字號。中文標題通常會轉成空字串，由呼叫端補隨機碼。 */
export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base;
}

export function randomSlugSuffix(len = 6): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

// ── 展示用的小工具 ──────────────────────────────────────────────────────────
/** 「2023 ⋅ 花蓮大理石 ⋅ 唯一作」 */
export function metaLine(parts: Array<string | number | null | undefined>): string {
  return parts.filter((p) => p !== null && p !== undefined && p !== "").join(" · ");
}
