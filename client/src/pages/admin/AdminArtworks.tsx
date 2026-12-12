import { useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { Copy, ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { usePermission } from "@/_core/usePermission";
import { trpc } from "@/_core/trpc";
import {
  CATEGORIES,
  CATEGORY_MAP,
  STOCK,
  STOCK_KEYS,
  formatPriceRange,
  publishLabel,
  type CategoryKey,
  type StockKey,
} from "@shared/gallery";
import { AdminLayout, AdminPageHeader } from "@/components/admin/AdminLayout";
import { EmptyState } from "@/components/site/EmptyState";
import { cn } from "@/lib/utils";

export default function AdminArtworks() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const initialCat = params.get("category");

  const [term, setTerm] = useState("");
  const [category, setCategory] = useState<CategoryKey | "">(
    initialCat && CATEGORY_MAP[initialCat as CategoryKey] ? (initialCat as CategoryKey) : "",
  );
  const [stock, setStock] = useState<StockKey | "">("");
  const [publish, setPublish] = useState<"" | "draft" | "published">("");
  const [toast, setToast] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const perm = usePermission();

  const list = trpc.admin.artworks.list.useQuery({
    search: term.trim() || undefined,
    category: category || undefined,
    stockStatus: stock || undefined,
    publishStatus: publish || undefined,
  });

  const setStockM = trpc.admin.artworks.setStock.useMutation({
    onSuccess: () => {
      void utils.admin.artworks.list.invalidate();
      void utils.admin.artworks.stats.invalidate();
      setToast("庫存狀態已更新");
      window.setTimeout(() => setToast(null), 2400);
    },
  });

  const duplicateM = trpc.admin.artworks.duplicate.useMutation({
    onSuccess: (row) => {
      void utils.admin.artworks.list.invalidate();
      setToast("已複製一筆草稿，正在開啟…");
      navigate(`/admin/artworks/${row.id}`);
    },
  });

  const removeM = trpc.admin.artworks.remove.useMutation({
    onSuccess: () => {
      void utils.admin.artworks.list.invalidate();
      void utils.admin.artworks.stats.invalidate();
      setConfirmDelete(null);
      setToast("作品已刪除");
      window.setTimeout(() => setToast(null), 2400);
    },
  });

  const rows = list.data ?? [];
  const activeFilters = useMemo(
    () => [term.trim(), category, stock, publish].filter(Boolean).length,
    [term, category, stock, publish],
  );

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="作品管理"
        title="作品資料庫"
        description="搜尋、依類別與庫存狀態篩選，直接切換庫存，或複製一筆作品當作新作品的起點。"
        actions={
          <Link
            to="/admin/artworks/new"
            className="inline-flex items-center gap-2 bg-ink px-5 py-2.5 text-[12px] tracking-[0.12em] text-primary-foreground transition-colors hover:bg-ochre"
          >
            <Plus className="h-3.5 w-3.5" />
            新增作品
          </Link>
        }
      />

      {/* 篩選列 */}
      <div className="mt-7 flex flex-col gap-4 border border-hairline bg-background p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
          <input
            className="field pl-9"
            placeholder="搜尋作品名稱、副標、媒材、短介…"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>
        <select
          className="field lg:w-44"
          value={category}
          onChange={(e) => setCategory(e.target.value as CategoryKey | "")}
        >
          <option value="">全部類別</option>
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.no} {c.name}
            </option>
          ))}
        </select>
        <select
          className="field lg:w-40"
          value={stock}
          onChange={(e) => setStock(e.target.value as StockKey | "")}
        >
          <option value="">全部庫存</option>
          {STOCK_KEYS.map((k) => (
            <option key={k} value={k}>
              {STOCK[k].label}
            </option>
          ))}
        </select>
        <select
          className="field lg:w-36"
          value={publish}
          onChange={(e) => setPublish(e.target.value as "" | "draft" | "published")}
        >
          <option value="">全部狀態</option>
          <option value="published">已發布</option>
          <option value="draft">草稿</option>
        </select>
        {activeFilters > 0 && (
          <button
            type="button"
            onClick={() => {
              setTerm("");
              setCategory("");
              setStock("");
              setPublish("");
            }}
            className="shrink-0 text-xs tracking-[0.1em] text-ochre hover:underline"
          >
            清除篩選
          </button>
        )}
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        共 {rows.length} 筆{activeFilters > 0 ? "（已套用篩選）" : ""}
      </p>

      {/* 列表 */}
      {list.isLoading ? (
        <div className="mt-4 space-y-px bg-hairline">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex animate-pulse items-center gap-4 bg-background p-4">
              <div className="h-16 w-16 bg-secondary" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-1/3 bg-secondary" />
                <div className="h-3 w-1/2 bg-secondary" />
              </div>
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          className="mt-4"
          eyebrow="作品資料庫"
          title={activeFilters > 0 ? "沒有符合條件的作品" : "資料庫裡還沒有作品"}
          body={
            activeFilters > 0
              ? "試著放寬搜尋字詞或清除篩選。也可以直接新增一件作品。"
              : "新增第一件作品後，它會出現在這裡。表單可以只填必填欄位先存草稿，之後再回來補完解說與圖片。"
          }
          action={
            <Link
              to="/admin/artworks/new"
              className="inline-flex items-center gap-2 bg-ink px-5 py-2.5 text-[12px] tracking-[0.12em] text-primary-foreground transition-colors hover:bg-ochre"
            >
              <Plus className="h-3.5 w-3.5" />
              新增作品
            </Link>
          }
        />
      ) : (
        <div className="mt-4 overflow-x-auto border border-hairline bg-background">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline text-[11px] tracking-[0.12em] text-muted-foreground">
                <th className="px-4 py-3 font-normal">作品</th>
                <th className="px-4 py-3 font-normal">類別</th>
                <th className="px-4 py-3 font-normal">價格區間</th>
                <th className="px-4 py-3 font-normal">庫存</th>
                <th className="px-4 py-3 font-normal">上架</th>
                <th className="px-4 py-3 text-right font-normal">動作</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-b border-hairline/70 last:border-0 hover:bg-card/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden bg-secondary">
                        {a.coverImageUrl ? (
                          <img src={a.coverImageUrl} alt="" className="h-full w-full object-cover" />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/admin/artworks/${a.id}`}
                          className="block truncate text-sm text-ink hover:text-ochre"
                        >
                          {a.title}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {[a.year, a.medium, a.dimensions].filter(Boolean).join(" · ")}
                        </p>
                        {a.isSample && (
                          <span className="mt-1 inline-block border border-dashed border-ink/25 px-1.5 text-[10px] text-ink/40">
                            範例
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink/70">
                    {CATEGORY_MAP[a.category as CategoryKey]?.name ?? a.category}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink/70">
                    {formatPriceRange(a.priceMin, a.priceMax)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      className="border border-input bg-[#fffdf9] px-2 py-1 text-xs text-ink"
                      value={a.stockStatus}
                      onChange={(e) =>
                        setStockM.mutate({ id: a.id, stockStatus: e.target.value as StockKey })
                      }
                      aria-label={`${a.title} 的庫存狀態`}
                    >
                      {STOCK_KEYS.map((k) => (
                        <option key={k} value={k}>
                          {STOCK[k].label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "border px-2 py-0.5 text-[10px] tracking-[0.1em]",
                        a.publishStatus === "published"
                          ? "border-ochre/40 text-ochre"
                          : "border-ink/20 text-ink/50",
                      )}
                    >
                      {publishLabel(a.publishStatus)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        to={`/admin/artworks/${a.id}`}
                        className="p-2 text-ink/50 transition-colors hover:text-ochre"
                        title="編輯"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => duplicateM.mutate({ id: a.id })}
                        className="p-2 text-ink/50 transition-colors hover:text-ochre"
                        title="複製一筆作為新作品"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      {a.publishStatus === "published" && (
                        <Link
                          to={`/works/${a.slug}`}
                          className="p-2 text-ink/50 transition-colors hover:text-ochre"
                          title="在網站上看"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      )}
                      {perm.can("artworks.delete") && (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(a.id)}
                        className="p-2 text-ink/40 transition-colors hover:text-destructive"
                        title="刪除"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 刪除確認 */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-5">
          <div className="w-full max-w-sm border border-hairline bg-background p-7">
            <h3 className="font-serif text-lg text-ink">確定刪除這件作品？</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              刪除後無法復原，對應的洽詢紀錄會保留但不再連到作品。若只是想從網站移除，
              建議把庫存狀態改為「已下架」。
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => removeM.mutate({ id: confirmDelete })}
                disabled={removeM.isPending}
                className="bg-destructive px-5 py-2.5 text-[12px] tracking-[0.12em] text-destructive-foreground disabled:opacity-50"
              >
                {removeM.isPending ? "刪除中…" : "確定刪除"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="border border-input px-5 py-2.5 text-[12px] tracking-[0.12em] text-ink"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 提示 */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 border border-ochre/40 bg-ink px-6 py-3 text-[13px] tracking-[0.08em] text-primary-foreground shadow-lg">
          {toast}
        </div>
      )}
    </AdminLayout>
  );
}
