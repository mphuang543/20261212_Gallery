import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "wouter";
import { AlertCircle, ArrowLeft, Check, ExternalLink, Loader2, Save } from "lucide-react";
import { trpc } from "@/_core/trpc";
import {
  CATEGORIES,
  STOCK,
  STOCK_KEYS,
  formatPriceRange,
  type CategoryKey,
  type StockKey,
} from "@shared/gallery";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { RichTextToolbar } from "@/components/admin/RichTextToolbar";
import { ImageUrlManager } from "@/components/admin/ImageUrlManager";
import { UploadButton } from "@/components/admin/UploadButton";
import { AiCopyPanel } from "@/components/admin/AiCopyPanel";
import { usePermission } from "@/_core/usePermission";
import { RichText } from "@/components/site/RichText";
import { cn } from "@/lib/utils";

interface FormState {
  title: string;
  subtitle: string;
  category: CategoryKey;
  medium: string;
  dimensions: string;
  year: string;
  edition: string;
  priceMin: string;
  priceMax: string;
  priceNote: string;
  displaySpace: string;
  targetBuyer: string;
  stockStatus: StockKey;
  stockQuantity: string;
  publishStatus: "draft" | "published";
  summary: string;
  description: string;
  curatorialNote: string;
  musicUrl: string;
  musicTitle: string;
  imageUrls: string[];
  isFeatured: boolean;
  sortOrder: string;
  isSample: boolean;
}

const EMPTY: FormState = {
  title: "",
  subtitle: "",
  category: "watercolor_oil",
  medium: "",
  dimensions: "",
  year: "",
  edition: "",
  priceMin: "",
  priceMax: "",
  priceNote: "",
  displaySpace: "",
  targetBuyer: "",
  stockStatus: "available",
  stockQuantity: "",
  publishStatus: "draft",
  summary: "",
  description: "",
  curatorialNote: "",
  musicUrl: "",
  musicTitle: "",
  imageUrls: [],
  isFeatured: false,
  sortOrder: "100",
  isSample: false,
};

const SECTIONS = [
  { id: "basic", no: "01", label: "基本資料" },
  { id: "classify", no: "02", label: "分類與定位" },
  { id: "price", no: "03", label: "價格與庫存" },
  { id: "story", no: "04", label: "作品解說" },
  { id: "music", no: "05", label: "配樂" },
  { id: "images", no: "06", label: "圖片" },
];

function num(v: string): number | null {
  const n = Number(v.replace(/[,\s]/g, ""));
  return v.trim() === "" || Number.isNaN(n) ? null : Math.round(n);
}

/** 一個欄位的標籤 + 提示 + 錯誤。 */
function Field({
  label,
  hint,
  required,
  error,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  error?: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-xs tracking-[0.1em] text-ink/75">
        {label}
        {required && <span className="ml-1 text-ochre">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-destructive">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function SectionCard({
  id,
  no,
  title,
  description,
  children,
}: {
  id: string;
  no: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border border-hairline bg-background">
      <header className="flex items-start gap-4 border-b border-hairline px-6 py-5">
        <span className="font-serif text-xl text-ochre/45">{no}</span>
        <div>
          <h2 className="font-serif text-lg text-ink">{title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
        </div>
      </header>
      <div className="px-6 py-6">{children}</div>
    </section>
  );
}

export default function AdminArtworkEditor() {
  const params = useParams<{ id?: string }>();
  const id = params.id;
  const isNew = !id;
  const utils = trpc.useUtils();
  const canPublish = usePermission().can("artworks.publish");

  const existing = trpc.admin.artworks.get.useQuery({ id: id ?? "" }, { enabled: Boolean(id) });
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(id ?? null);
  const [previewMode, setPreviewMode] = useState<"edit" | "preview">("edit");
  const descRef = useRef<HTMLTextAreaElement | null>(null);
  const loadedRef = useRef(false);

  // 載入現有作品
  useEffect(() => {
    if (!existing.data || loadedRef.current) return;
    const a = existing.data;
    setForm({
      title: a.title,
      subtitle: a.subtitle ?? "",
      category: a.category as CategoryKey,
      medium: a.medium,
      dimensions: a.dimensions,
      year: a.year ? String(a.year) : "",
      edition: a.edition ?? "",
      priceMin: a.priceMin ? String(a.priceMin) : "",
      priceMax: a.priceMax ? String(a.priceMax) : "",
      priceNote: a.priceNote ?? "",
      displaySpace: a.displaySpace ?? "",
      targetBuyer: a.targetBuyer ?? "",
      stockStatus: a.stockStatus as StockKey,
      stockQuantity: a.stockQuantity == null ? "" : String(a.stockQuantity),
      publishStatus: a.publishStatus as "draft" | "published",
      summary: a.summary,
      description: a.description,
      curatorialNote: a.curatorialNote ?? "",
      musicUrl: a.musicUrl ?? "",
      musicTitle: a.musicTitle ?? "",
      imageUrls: [a.coverImageUrl, ...(a.imageUrls ?? [])].filter(
        (u, i, arr): u is string => Boolean(u) && arr.indexOf(u) === i,
      ),
      isFeatured: a.isFeatured,
      sortOrder: String(a.sortOrder),
      isSample: a.isSample,
    });
    loadedRef.current = true;
  }, [existing.data]);

  // 離開未儲存提醒
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
    if (errors[key as string]) setErrors((e) => ({ ...e, [key as string]: "" }));
  }

  const createM = trpc.admin.artworks.createDraft.useMutation();
  const updateM = trpc.admin.artworks.updateDraft.useMutation();
  const saving = createM.isPending || updateM.isPending;

  function validate(publishing: boolean) {
    const next: Record<string, string> = {};
    if (!form.title.trim()) next.title = "請填寫作品名稱";
    if (publishing) {
      if (!form.medium.trim()) next.medium = "要發布作品，請填寫媒材";
      if (!form.dimensions.trim()) next.dimensions = "要發布作品，請填寫尺寸";
      if (!form.summary.trim()) next.summary = "要發布作品，請寫一句話短介";
    }
    const min = num(form.priceMin);
    const max = num(form.priceMax);
    if (min != null && max != null && min > max) next.priceMax = "價格上限不可低於下限";
    if (form.year.trim()) {
      const y = Number(form.year);
      if (!Number.isInteger(y) || y < 1900 || y > 2100) next.year = "年份請填 1900–2100 之間的數字";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function save(publish?: boolean) {
    const publishing = publish ?? form.publishStatus === "published";
    if (!validate(publishing)) {
      setToast(null);
      const first = document.querySelector(".field-error");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      category: form.category,
      medium: form.medium.trim(),
      dimensions: form.dimensions.trim(),
      year: form.year.trim() ? Number(form.year) : null,
      edition: form.edition.trim() || null,
      priceMin: num(form.priceMin),
      priceMax: num(form.priceMax),
      priceNote: form.priceNote.trim() || null,
      displaySpace: form.displaySpace.trim() || null,
      targetBuyer: form.targetBuyer.trim() || null,
      stockStatus: form.stockStatus,
      stockQuantity: num(form.stockQuantity),
      publishStatus: publishing ? ("published" as const) : ("draft" as const),
      summary: form.summary.trim(),
      description: form.description,
      curatorialNote: form.curatorialNote.trim() || null,
      musicUrl: form.musicUrl.trim() || null,
      musicTitle: form.musicTitle.trim() || null,
      coverImageUrl: form.imageUrls[0] ?? null,
      imageUrls: form.imageUrls.slice(1),
      isFeatured: form.isFeatured,
      sortOrder: num(form.sortOrder) ?? 100,
      isSample: form.isSample,
    };

    try {
      if (savedId) {
        await updateM.mutateAsync({ id: savedId, patch: payload });
      } else {
        const row = await createM.mutateAsync(payload);
        setSavedId(row.id);
        window.history.replaceState(null, "", `/admin/artworks/${row.id}`);
      }
      setDirty(false);
      setForm((f) => ({ ...f, publishStatus: publishing ? "published" : "draft" }));
      void utils.admin.artworks.list.invalidate();
      void utils.admin.artworks.stats.invalidate();
      void utils.artworks.list.invalidate();
      void utils.artworks.counts.invalidate();
      void utils.artworks.featured.invalidate();
      setToast(publishing ? "已儲存並發布到網站" : "已存為草稿");
      window.setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "儲存失敗，請稍後再試。" });
    }
  }

  const pricePreview = useMemo(
    () => formatPriceRange(num(form.priceMin), num(form.priceMax)),
    [form.priceMin, form.priceMax],
  );

  if (id && existing.isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center gap-3 py-20 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          載入作品…
        </div>
      </AdminLayout>
    );
  }

  if (id && existing.isError) {
    return (
      <AdminLayout>
        <div className="border border-hairline bg-background px-8 py-14">
          <h1 className="font-serif text-xl text-ink">找不到這件作品</h1>
          <p className="mt-3 text-sm text-muted-foreground">它可能已被刪除。</p>
          <Link to="/admin/artworks" className="mt-6 inline-block text-sm text-ochre hover:underline">
            ← 回到作品列表
          </Link>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      {/* 頂部：標題 + 儲存 */}
      <div className="sticky top-16 z-30 -mx-5 mb-8 border-b border-hairline bg-[#f1ece3]/95 px-5 py-4 backdrop-blur-sm sm:-mx-8 sm:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <Link
              to="/admin/artworks"
              className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.12em] text-muted-foreground hover:text-ochre"
            >
              <ArrowLeft className="h-3 w-3" />
              作品列表
            </Link>
            <h1 className="mt-1.5 truncate font-serif text-xl text-ink sm:text-2xl">
              {isNew && !savedId ? "新增作品" : form.title || "未命名作品"}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
              <span
                className={cn(
                  "border px-1.5 py-0.5 tracking-[0.1em]",
                  form.publishStatus === "published"
                    ? "border-ochre/40 text-ochre"
                    : "border-ink/20 text-ink/50",
                )}
              >
                {form.publishStatus === "published" ? "已發布" : "草稿"}
              </span>
              {dirty ? (
                <span className="text-ochre">有未儲存的變更</span>
              ) : (
                <span>已儲存</span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {savedId && form.publishStatus === "published" && (
              <Link
                to={`/works/${existing.data?.slug ?? ""}`}
                className="inline-flex items-center gap-1.5 border border-input px-4 py-2.5 text-[12px] tracking-[0.1em] text-ink/70 hover:border-ochre hover:text-ochre"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                看網站
              </Link>
            )}
            {canPublish ? (
              <>
            <button
              type="button"
              onClick={() => void save(false)}
              disabled={saving}
              className="inline-flex items-center gap-2 border border-ink/25 px-5 py-2.5 text-[12px] tracking-[0.1em] text-ink transition-colors hover:border-ochre hover:text-ochre disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              存草稿
            </button>
            <button
              type="button"
              onClick={() => void save(true)}
              disabled={saving}
              className="inline-flex items-center gap-2 bg-ink px-5 py-2.5 text-[12px] tracking-[0.1em] text-primary-foreground transition-colors hover:bg-ochre disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              儲存並發布
            </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving}
                title="你沒有發布權限：儲存後維持目前的上架狀態，由管理者決定是否發布"
                className="inline-flex items-center gap-2 bg-ink px-5 py-2.5 text-[12px] tracking-[0.1em] text-primary-foreground transition-colors hover:bg-ochre disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                儲存
              </button>
            )}
          </div>
        </div>
        {errors.form && (
          <p className="mt-3 flex items-center gap-2 border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            <AlertCircle className="h-3.5 w-3.5" />
            {errors.form}
          </p>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[200px_1fr]">
        {/* 側邊目錄 */}
        <nav className="hidden lg:block">
          <div className="sticky top-44 space-y-1">
            <p className="mb-3 text-[10px] tracking-[0.2em] text-muted-foreground">表單區塊</p>
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="flex items-baseline gap-2 py-1.5 text-[12px] text-ink/60 transition-colors hover:text-ochre"
              >
                <span className="font-serif text-[11px] text-ochre/50">{s.no}</span>
                {s.label}
              </a>
            ))}
            <div className="mt-6 border-t border-hairline pt-4">
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                只有「作品名稱」是必填。其餘可以先留白存草稿，之後再回來補完。
              </p>
            </div>
          </div>
        </nav>

        <div className="space-y-6">
          {/* 01 基本資料 */}
          <SectionCard
            id="basic"
            no="01"
            title="基本資料"
            description="作品叫什麼、用什麼做的、多大、哪一年。這些會直接顯示在作品頁的資料表。"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="作品名稱"
                required
                htmlFor="title"
                error={errors.title}
                hint="例如：〈潮間帶 III〉"
                className="sm:col-span-2"
              >
                <input
                  id="title"
                  className={cn("field", errors.title && "field-error")}
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="作品名稱"
                />
              </Field>
              <Field
                label="副標"
                htmlFor="subtitle"
                hint="選填。一句補充，例如「花蓮大理石 · 單件」"
                className="sm:col-span-2"
              >
                <input
                  id="subtitle"
                  className="field"
                  value={form.subtitle}
                  onChange={(e) => set("subtitle", e.target.value)}
                  placeholder="副標（選填）"
                />
              </Field>
              <Field
                label="媒材"
                htmlFor="medium"
                error={errors.medium}
                hint="石材、耐候鋼、水彩紙、亞麻布油彩…"
              >
                <input
                  id="medium"
                  className={cn("field", errors.medium && "field-error")}
                  value={form.medium}
                  onChange={(e) => set("medium", e.target.value)}
                  placeholder="例如：花蓮大理石、手工打磨"
                />
              </Field>
              <Field
                label="尺寸"
                htmlFor="dimensions"
                error={errors.dimensions}
                hint="高 × 寬 × 深（cm）。平面作品寫高 × 寬。"
              >
                <input
                  id="dimensions"
                  className={cn("field", errors.dimensions && "field-error")}
                  value={form.dimensions}
                  onChange={(e) => set("dimensions", e.target.value)}
                  placeholder="例如：180 × 90 × 75 cm"
                />
              </Field>
              <Field label="年份" htmlFor="year" error={errors.year} hint="創作完成年份">
                <input
                  id="year"
                  className={cn("field", errors.year && "field-error")}
                  value={form.year}
                  onChange={(e) => set("year", e.target.value)}
                  placeholder="2024"
                  inputMode="numeric"
                />
              </Field>
              <Field label="版數" htmlFor="edition" hint="原件寫「唯一作」；限量寫「1/8」">
                <input
                  id="edition"
                  className="field"
                  value={form.edition}
                  onChange={(e) => set("edition", e.target.value)}
                  placeholder="唯一作 / 1/8"
                />
              </Field>
            </div>
          </SectionCard>

          {/* 02 分類與定位 */}
          <SectionCard
            id="classify"
            no="02"
            title="分類與定位"
            description="決定它出現在網站的哪一個分區，以及它適合放在什麼空間、賣給誰。"
          >
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-xs tracking-[0.1em] text-ink/75">
                  類別 <span className="text-ochre">*</span>
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => set("category", c.key)}
                      className={cn(
                        "border px-4 py-3 text-left transition-colors",
                        form.category === c.key
                          ? "border-ochre bg-ochre/5"
                          : "border-hairline hover:border-ink/30",
                      )}
                    >
                      <span className="flex items-baseline gap-2">
                        <span className="font-serif text-sm text-ochre/60">{c.no}</span>
                        <span className="text-sm text-ink">{c.name}</span>
                      </span>
                      <span className="mt-1 block text-[11px] leading-relaxed text-muted-foreground">
                        {c.tagline}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="適合的展示空間"
                  htmlFor="displaySpace"
                  hint="例如：大樓一樓大廳、客廳主牆、庭園入口"
                >
                  <input
                    id="displaySpace"
                    className="field"
                    value={form.displaySpace}
                    onChange={(e) => set("displaySpace", e.target.value)}
                    placeholder="例如：挑高 4 米以上的室內大廳"
                  />
                </Field>
                <Field
                  label="銷售對象"
                  htmlFor="targetBuyer"
                  hint="例如：個人收藏、建設公司、藝術收藏家"
                >
                  <input
                    id="targetBuyer"
                    className="field"
                    value={form.targetBuyer}
                    onChange={(e) => set("targetBuyer", e.target.value)}
                    placeholder="例如：企業典藏、私人收藏"
                  />
                </Field>
              </div>

              <Field
                label="一句話短介"
                htmlFor="summary"
                error={errors.summary}
                hint="會出現在作品卡與作品頁開頭。建議 40–80 字，寫這件作品最想被記住的一件事。"
              >
                <textarea
                  id="summary"
                  rows={3}
                  className={cn("field resize-y", errors.summary && "field-error")}
                  value={form.summary}
                  onChange={(e) => set("summary", e.target.value)}
                  placeholder="例如：一塊被海水磨了三十年的石頭，切口保留著採石場的鋸痕。"
                />
              </Field>
            </div>
          </SectionCard>

          {/* 03 價格與庫存 */}
          <SectionCard
            id="price"
            no="03"
            title="價格與庫存"
            description="價格區間會顯示在作品頁；庫存狀態決定它能不能被洽詢、是否還出現在網站上。"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="價格下限（NT$）" htmlFor="priceMin" hint="整數，不用逗號">
                <input
                  id="priceMin"
                  className="field"
                  value={form.priceMin}
                  onChange={(e) => set("priceMin", e.target.value)}
                  placeholder="180000"
                  inputMode="numeric"
                />
              </Field>
              <Field label="價格上限（NT$）" htmlFor="priceMax" error={errors.priceMax} hint="單一價格就與下限填一樣">
                <input
                  id="priceMax"
                  className={cn("field", errors.priceMax && "field-error")}
                  value={form.priceMax}
                  onChange={(e) => set("priceMax", e.target.value)}
                  placeholder="220000"
                  inputMode="numeric"
                />
              </Field>
              <Field
                label="價格補充說明"
                htmlFor="priceNote"
                hint="例如：含安裝與結構技師簽證；或「依基地條件另行報價」"
                className="sm:col-span-2"
              >
                <input
                  id="priceNote"
                  className="field"
                  value={form.priceNote}
                  onChange={(e) => set("priceNote", e.target.value)}
                  placeholder="價格補充說明（選填）"
                />
              </Field>
            </div>

            <div className="mt-5 border border-hairline bg-card/60 px-4 py-3">
              <p className="text-[11px] tracking-[0.1em] text-muted-foreground">網站上會顯示</p>
              <p className="mt-1 font-serif text-lg text-ink">{pricePreview}</p>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field label="庫存狀態" htmlFor="stockStatus" hint={STOCK[form.stockStatus].hint}>
                <select
                  id="stockStatus"
                  className="field"
                  value={form.stockStatus}
                  onChange={(e) => set("stockStatus", e.target.value as StockKey)}
                >
                  {STOCK_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {STOCK[k].label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="現貨數量"
                htmlFor="stockQuantity"
                hint={form.category === "woodcarving" ? "木雕量產品請填寫，賣出後調整" : "單件創作留空即可"}
              >
                <input
                  id="stockQuantity"
                  className="field"
                  value={form.stockQuantity}
                  onChange={(e) => set("stockQuantity", e.target.value.replace(/[^\d]/g, ""))}
                  inputMode="numeric"
                  placeholder="留空＝不顯示數量"
                />
              </Field>
              <Field label="排序" htmlFor="sortOrder" hint="數字越小越前面；同類別內比較">
                <input
                  id="sortOrder"
                  className="field"
                  value={form.sortOrder}
                  onChange={(e) => set("sortOrder", e.target.value)}
                  inputMode="numeric"
                />
              </Field>
            </div>

            <div className="mt-6 space-y-3 border-t border-hairline pt-5">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => set("isFeatured", e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#8a5a3b]"
                />
                <span>
                  <span className="block text-sm text-ink">首頁精選</span>
                  <span className="block text-[11px] text-muted-foreground">
                    勾選後會出現在首頁「展間精選」。建議同時只留 4–6 件。
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={form.isSample}
                  onChange={(e) => set("isSample", e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#8a5a3b]"
                />
                <span>
                  <span className="block text-sm text-ink">標記為範例資料</span>
                  <span className="block text-[11px] text-muted-foreground">
                    網站上會顯示「範例」標籤。換成真實作品後請取消勾選。
                  </span>
                </span>
              </label>
            </div>
          </SectionCard>

          {/* 04 作品解說 */}
          <SectionCard
            id="story"
            no="04"
            title="作品解說"
            description="這是訪客停留最久的地方。可以寫長文，用工具列加標題、粗體、項目與引言，右側即時看到排版結果。"
          >
            <AiCopyPanel
              facts={{ ...form, coverImageUrl: form.imageUrls[0] ?? null }}
              onApply={(r) => {
                set("summary", r.summary);
                set("description", r.description);
                set("curatorialNote", r.curatorialNote);
              }}
            />
            <div className="mb-3 flex items-center gap-1 border border-hairline bg-secondary/40 p-1">
              {(
                [
                  { k: "edit" as const, label: "編輯" },
                  { k: "preview" as const, label: "即時預覽" },
                ]
              ).map((t) => (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => setPreviewMode(t.k)}
                  className={cn(
                    "px-4 py-1.5 text-[12px] tracking-[0.1em] transition-colors",
                    previewMode === t.k ? "bg-background text-ink" : "text-ink/55 hover:text-ink",
                  )}
                >
                  {t.label}
                </button>
              ))}
              <span className="ml-auto pr-2 text-[11px] text-muted-foreground">
                {form.description.length.toLocaleString()} 字元
              </span>
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              <div className={cn(previewMode === "preview" && "hidden xl:block")}>
                <RichTextToolbar
                  value={form.description}
                  onChange={(v) => set("description", v)}
                  textareaRef={descRef}
                />
                <textarea
                  ref={descRef}
                  className="field editor thin-scroll border-t-0"
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder={
                    "從這件作品怎麼開始寫起。\n\n## 關於材質\n\n石頭的紋理、紙張的吸水、木頭的纖維。\n\n> 一句你想讓訪客記住的話。\n\n- 項目一\n- 項目二"
                  }
                />
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                  支援：<code className="bg-secondary px-1">## 標題</code>　
                  <code className="bg-secondary px-1">**粗體**</code>　
                  <code className="bg-secondary px-1">&gt; 引言</code>　
                  <code className="bg-secondary px-1">- 項目</code>　空白行分段。
                </p>
              </div>

              <div className={cn(previewMode === "edit" && "hidden xl:block")}>
                <p className="mb-2 text-[11px] tracking-[0.1em] text-muted-foreground">
                  訪客看到的樣子
                </p>
                <div className="thin-scroll max-h-[34rem] overflow-y-auto border border-hairline bg-[#fffdf9] px-6 py-6">
                  {form.description.trim() ? (
                    <RichText source={form.description} />
                  ) : (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      開始在左邊寫字，這裡會即時顯示排版後的效果。
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6">
              <Field
                label="策展補充"
                htmlFor="curatorialNote"
                hint="選填。展覽說明、得獎紀錄、收藏建議等，會以側欄小方塊顯示在作品頁。"
              >
                <textarea
                  id="curatorialNote"
                  rows={3}
                  className="field resize-y"
                  value={form.curatorialNote}
                  onChange={(e) => set("curatorialNote", e.target.value)}
                  placeholder="例如：2024 年入選某某美術館典藏評審。"
                />
              </Field>
            </div>
          </SectionCard>

          {/* 05 配樂 */}
          <SectionCard
            id="music"
            no="05"
            title="配樂"
            description="選填。上傳音檔或貼上網址，作品頁會出現一個播放按鈕。建議 60–120 秒的環境音樂。"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <UploadButton
                  kind="audio"
                  accept="audio/mpeg,audio/wav,audio/x-wav,audio/ogg,audio/mp4,audio/x-m4a,.mp3,.wav,.m4a,.ogg"
                  label="從電腦上傳配樂"
                  onUploaded={(urls) => set("musicUrl", urls[0])}
                />
                <p className="text-[11px] text-muted-foreground">MP3 / WAV / M4A，30 MB 以內。</p>
              </div>
              <Field
                label="配樂網址"
                htmlFor="musicUrl"
                hint="上傳後會自動填入；也可貼外部網址"
                className="sm:col-span-2"
              >
                <input
                  id="musicUrl"
                  className="field font-mono text-xs"
                  value={form.musicUrl}
                  onChange={(e) => set("musicUrl", e.target.value)}
                  placeholder="https://example.com/ambient.mp3"
                />
              </Field>
              <Field label="曲名" htmlFor="musicTitle" hint="顯示在播放器上" className="sm:col-span-2">
                <input
                  id="musicTitle"
                  className="field"
                  value={form.musicTitle}
                  onChange={(e) => set("musicTitle", e.target.value)}
                  placeholder="例如：石頭的呼吸"
                />
              </Field>
            </div>
            {form.musicUrl.trim() && (
              <div className="mt-4 border border-hairline bg-card/60 px-4 py-3">
                <p className="text-[11px] tracking-[0.1em] text-muted-foreground">試聽</p>
                <audio src={form.musicUrl} controls className="mt-2 w-full" preload="none" />
              </div>
            )}
          </SectionCard>

          {/* 06 圖片 */}
          <SectionCard
            id="images"
            no="06"
            title="圖片"
            description="從電腦上傳或貼上網址。第一張就是主視覺，會用在作品卡與首頁；其餘會出現在作品頁的縮圖列。"
          >
            <ImageUrlManager urls={form.imageUrls} onChange={(next) => set("imageUrls", next)} />
          </SectionCard>

          {/* 底部儲存 */}
          <div className="flex flex-wrap items-center justify-between gap-4 border border-hairline bg-background px-6 py-5">
            <p className="text-xs text-muted-foreground">
              {dirty ? "有未儲存的變更。" : "所有變更都已儲存。"}
            </p>
            <div className="flex gap-2">
              {canPublish ? (
                <>
              <button
                type="button"
                onClick={() => void save(false)}
                disabled={saving}
                className="border border-ink/25 px-5 py-2.5 text-[12px] tracking-[0.1em] text-ink hover:border-ochre hover:text-ochre disabled:opacity-50"
              >
                存草稿
              </button>
              <button
                type="button"
                onClick={() => void save(true)}
                disabled={saving}
                className="bg-ink px-5 py-2.5 text-[12px] tracking-[0.1em] text-primary-foreground hover:bg-ochre disabled:opacity-50"
              >
                儲存並發布
              </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={saving}
                  className="bg-ink px-5 py-2.5 text-[12px] tracking-[0.1em] text-primary-foreground hover:bg-ochre disabled:opacity-50"
                >
                  儲存（由管理者發布）
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 border border-ochre/40 bg-ink px-6 py-3 text-[13px] tracking-[0.08em] text-primary-foreground shadow-lg">
          <Check className="h-4 w-4 text-ochre" />
          {toast}
        </div>
      )}
    </AdminLayout>
  );
}
