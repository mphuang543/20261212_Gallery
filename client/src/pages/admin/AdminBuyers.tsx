import { useState } from "react";
import { CalendarClock, ChevronDown, Compass, Mail, Phone, Plus, Search, Trash2 } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { usePermission } from "@/_core/usePermission";
import { AdminLayout, AdminPageHeader } from "@/components/admin/AdminLayout";
import { EmptyState } from "@/components/site/EmptyState";
import { cn } from "@/lib/utils";
import { CATEGORIES, CATEGORY_MAP, type CategoryKey } from "@shared/gallery";
import {
  BUYER_STATUS,
  BUYER_STATUS_KEYS,
  BUYER_TYPE_KEYS,
  BUYER_TYPES,
  PROSPECTING_GUIDE,
  isBuyerStatus,
  isBuyerType,
  type BuyerStatusKey,
  type BuyerTypeKey,
} from "@shared/buyers";

type BuyerForm = {
  name: string;
  contactPerson: string;
  buyerType: BuyerTypeKey;
  interestedCategories: CategoryKey[];
  status: BuyerStatusKey;
  email: string;
  phone: string;
  region: string;
  source: string;
  budgetNote: string;
  notes: string;
  nextFollowUp: string;
};

const EMPTY: BuyerForm = {
  name: "",
  contactPerson: "",
  buyerType: "developer",
  interestedCategories: [],
  status: "prospect",
  email: "",
  phone: "",
  region: "",
  source: "",
  budgetNote: "",
  notes: "",
  nextFollowUp: "",
};

type BuyerRow = {
  id: string;
  name: string;
  contactPerson: string | null;
  buyerType: string;
  interestedCategories: string[];
  status: string;
  email: string | null;
  phone: string | null;
  region: string | null;
  source: string | null;
  budgetNote: string | null;
  notes: string | null;
  nextFollowUp: string | null;
  updatedAt: Date | string;
};

function toForm(b: BuyerRow): BuyerForm {
  return {
    name: b.name,
    contactPerson: b.contactPerson ?? "",
    buyerType: isBuyerType(b.buyerType) ? b.buyerType : "other",
    interestedCategories: b.interestedCategories.filter((c): c is CategoryKey => c in CATEGORY_MAP),
    status: isBuyerStatus(b.status) ? b.status : "prospect",
    email: b.email ?? "",
    phone: b.phone ?? "",
    region: b.region ?? "",
    source: b.source ?? "",
    budgetNote: b.budgetNote ?? "",
    notes: b.notes ?? "",
    nextFollowUp: b.nextFollowUp ?? "",
  };
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs tracking-[0.12em] text-ink/70">
      {children}
    </label>
  );
}

/** 新增／編輯買家的表單。 */
function BuyerEditor({
  initial,
  submitLabel,
  busy,
  error,
  onSubmit,
  onCancel,
}: {
  initial: BuyerForm;
  submitLabel: string;
  busy: boolean;
  error: string | null;
  onSubmit: (f: BuyerForm) => void;
  onCancel: () => void;
}) {
  const [f, setF] = useState<BuyerForm>(initial);
  const set = <K extends keyof BuyerForm>(k: K, v: BuyerForm[K]) => setF((p) => ({ ...p, [k]: v }));

  function changeType(t: BuyerTypeKey) {
    // 尚未選類別時，依買家類型帶入建議的作品類別
    setF((p) => ({
      ...p,
      buyerType: t,
      interestedCategories: p.interestedCategories.length ? p.interestedCategories : BUYER_TYPES[t].categories,
    }));
  }

  function toggleCat(c: CategoryKey) {
    set(
      "interestedCategories",
      f.interestedCategories.includes(c) ? f.interestedCategories.filter((x) => x !== c) : [...f.interestedCategories, c],
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(f);
      }}
      className="space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Label htmlFor="b-name">單位／姓名 *</Label>
          <input id="b-name" className="field" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="例如：台中市政府文化局" />
        </div>
        <div>
          <Label htmlFor="b-contact">聯絡窗口</Label>
          <input id="b-contact" className="field" value={f.contactPerson} onChange={(e) => set("contactPerson", e.target.value)} placeholder="姓名與職稱" />
        </div>
        <div>
          <Label htmlFor="b-type">買家類型</Label>
          <select id="b-type" className="field" value={f.buyerType} onChange={(e) => changeType(e.target.value as BuyerTypeKey)}>
            {BUYER_TYPE_KEYS.map((k) => (
              <option key={k} value={k}>
                {BUYER_TYPES[k].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="b-email">Email</Label>
          <input id="b-email" className="field" value={f.email} onChange={(e) => set("email", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="b-phone">電話</Label>
          <input id="b-phone" className="field" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="b-region">地區</Label>
          <input id="b-region" className="field" value={f.region} onChange={(e) => set("region", e.target.value)} placeholder="例如：台中、新竹科學園區" />
        </div>
        <div>
          <Label htmlFor="b-status">開發進度</Label>
          <select id="b-status" className="field" value={f.status} onChange={(e) => set("status", e.target.value as BuyerStatusKey)}>
            {BUYER_STATUS_KEYS.map((k) => (
              <option key={k} value={k}>
                {BUYER_STATUS[k]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="b-follow">下次跟進日期</Label>
          <input id="b-follow" type="date" className="field" value={f.nextFollowUp} onChange={(e) => set("nextFollowUp", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="b-source">來源</Label>
          <input id="b-source" className="field" value={f.source} onChange={(e) => set("source", e.target.value)} placeholder="標案公告、藝博會、朋友介紹…" />
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs tracking-[0.12em] text-ink/70">有興趣的作品類別</p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const on = f.interestedCategories.includes(c.key);
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => toggleCat(c.key)}
                className={cn(
                  "border px-3 py-1.5 text-[12px] tracking-[0.08em] transition-colors",
                  on ? "border-ochre bg-ochre text-primary-foreground" : "border-input text-ink/65 hover:border-ochre hover:text-ochre",
                )}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <div>
          <Label htmlFor="b-budget">預算／規模</Label>
          <textarea id="b-budget" rows={3} className="field resize-y" value={f.budgetNote} onChange={(e) => set("budgetNote", e.target.value)} placeholder="例如：公共藝術預算約 350 萬；預計 2027 Q2 公告" />
        </div>
        <div>
          <Label htmlFor="b-notes">聯繫紀錄與備註</Label>
          <textarea id="b-notes" rows={3} className="field resize-y" value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder="每次聯繫的日期與重點，方便下次接續" />
          <button
            type="button"
            onClick={() => set("notes", `${f.notes.trim() ? `${f.notes.trim()}\n` : ""}${today()} `)}
            className="mt-1.5 text-[11px] text-ochre hover:underline"
          >
            ＋ 加一行今天的紀錄
          </button>
        </div>
      </div>

      {error && <p className="text-[12px] text-destructive">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="bg-ink px-5 py-2.5 text-[12px] tracking-[0.1em] text-primary-foreground hover:bg-ochre disabled:opacity-50">
          {busy ? "儲存中…" : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className="border border-ink/25 px-5 py-2.5 text-[12px] tracking-[0.1em] text-ink hover:border-ochre hover:text-ochre">
          取消
        </button>
      </div>
    </form>
  );
}

function payload(f: BuyerForm) {
  return { ...f, name: f.name.trim(), nextFollowUp: f.nextFollowUp || null };
}

export default function AdminBuyers() {
  const utils = trpc.useUtils();
  const [status, setStatus] = useState<BuyerStatusKey | "">("");
  const [type, setType] = useState<BuyerTypeKey | "">("");
  const [category, setCategory] = useState<CategoryKey | "">("");
  const [qText, setQText] = useState("");
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const canDelete = usePermission().can("buyers.delete");

  const list = trpc.buyers.list.useQuery({
    q: qText.trim() || undefined,
    status: status || undefined,
    type: type || undefined,
    category: category || undefined,
  });
  const counts = trpc.buyers.counts.useQuery();
  const refresh = () => {
    void utils.buyers.list.invalidate();
    void utils.buyers.counts.invalidate();
  };
  const createM = trpc.buyers.create.useMutation({ onSuccess: refresh });
  const updateM = trpc.buyers.update.useMutation({ onSuccess: refresh });
  const removeM = trpc.buyers.remove.useMutation({ onSuccess: refresh });

  async function create(f: BuyerForm) {
    setError(null);
    try {
      const row = await createM.mutateAsync(payload(f));
      setCreating(false);
      setOpenId(row.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "儲存失敗");
    }
  }

  async function update(id: string, f: BuyerForm) {
    setError(null);
    try {
      await updateM.mutateAsync({ id, data: payload(f) });
      setEditingId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "儲存失敗");
    }
  }

  const rows = (list.data ?? []) as BuyerRow[];
  const total = counts.data?.total ?? 0;
  const todayStr = today();
  const filtered = Boolean(status || type || category || qText.trim());

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="買家名單"
        title="潛力買家"
        description="記錄公共藝術標案單位、建設公司、收藏家與通路，追蹤每一位的開發進度與下次跟進日期。"
        actions={
          <button
            type="button"
            onClick={() => {
              setCreating(true);
              setError(null);
            }}
            className="inline-flex items-center gap-2 bg-ink px-5 py-2.5 text-[12px] tracking-[0.12em] text-primary-foreground hover:bg-ochre"
          >
            <Plus className="h-3.5 w-3.5" />
            新增買家
          </button>
        }
      />

      {/* 開發指引 */}
      <div className="mt-6 border border-hairline bg-card/60">
        <button type="button" onClick={() => setShowGuide((v) => !v)} className="flex w-full items-center gap-2 px-5 py-3 text-left">
          <Compass className="h-4 w-4 text-ochre" />
          <span className="text-sm text-ink">去哪裡找買家？各作品線的開發指引</span>
          <ChevronDown className={cn("ml-auto h-4 w-4 text-ink/50 transition-transform", showGuide && "rotate-180")} />
        </button>
        {showGuide && (
          <div className="grid gap-px border-t border-hairline bg-hairline sm:grid-cols-2">
            {PROSPECTING_GUIDE.map((g) => (
              <div key={g.category} className="bg-background px-5 py-4">
                <p className="text-sm text-ink">
                  {CATEGORY_MAP[g.category].no}　{CATEGORY_MAP[g.category].name}
                </p>
                <p className="mt-1 text-[12px] text-muted-foreground">對象：{g.who}</p>
                <ul className="mt-2 space-y-1 text-[12px] leading-relaxed text-ink/75">
                  {g.where.map((w) => (
                    <li key={w}>・{w}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {creating && (
        <div className="mt-6 border border-ochre/40 bg-card/70 px-5 py-5">
          <p className="mb-4 text-sm text-ink">新增買家</p>
          <BuyerEditor initial={{ ...EMPTY, interestedCategories: BUYER_TYPES.developer.categories }} submitLabel="新增" busy={createM.isPending} error={error} onSubmit={(f) => void create(f)} onCancel={() => setCreating(false)} />
        </div>
      )}

      {/* 狀態分頁 */}
      <div className="mt-7 flex flex-wrap items-center gap-2 border-b border-hairline pb-4">
        <button
          type="button"
          onClick={() => setStatus("")}
          className={cn("px-4 py-2 text-[12px] tracking-[0.1em]", status === "" ? "bg-ink text-primary-foreground" : "text-ink/60 hover:text-ink")}
        >
          全部 <span className="ml-1 opacity-60">{total}</span>
        </button>
        {BUYER_STATUS_KEYS.map((k) => {
          const n = counts.data?.rows.find((r) => r.status === k)?.count ?? 0;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setStatus(k)}
              className={cn("px-4 py-2 text-[12px] tracking-[0.1em]", status === k ? "bg-ink text-primary-foreground" : "text-ink/60 hover:text-ink")}
            >
              {BUYER_STATUS[k]} <span className="ml-1 opacity-60">{n}</span>
            </button>
          );
        })}
      </div>

      {/* 篩選 */}
      <div className="mt-4 grid gap-3 sm:grid-cols-[1.5fr_1fr_1fr]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
          <input className="field pl-9" value={qText} onChange={(e) => setQText(e.target.value)} placeholder="搜尋名稱、窗口、地區、備註" />
        </div>
        <select className="field" value={type} onChange={(e) => setType(e.target.value as BuyerTypeKey | "")}>
          <option value="">全部買家類型</option>
          {BUYER_TYPE_KEYS.map((k) => (
            <option key={k} value={k}>
              {BUYER_TYPES[k].label}
            </option>
          ))}
        </select>
        <select className="field" value={category} onChange={(e) => setCategory(e.target.value as CategoryKey | "")}>
          <option value="">對所有作品類別</option>
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              對「{c.name}」有興趣
            </option>
          ))}
        </select>
      </div>

      {list.isLoading ? (
        <div className="mt-4 h-24 animate-pulse bg-secondary/50" />
      ) : rows.length === 0 ? (
        <EmptyState
          className="mt-6"
          eyebrow="買家名單"
          title={filtered ? "沒有符合條件的買家" : "還沒有任何潛力買家"}
          body={
            filtered
              ? "調整上方的篩選條件，或清除搜尋文字。"
              : "按「新增買家」記下第一位潛在客戶，或到洽詢收件匣把網站洽詢轉成買家。不知道從哪裡開始？打開上方的開發指引。"
          }
        />
      ) : (
        <ul className="mt-4 space-y-px bg-hairline">
          {rows.map((b) => {
            const open = openId === b.id;
            const editing = editingId === b.id;
            const overdue = b.nextFollowUp && b.nextFollowUp <= todayStr && b.status !== "won" && b.status !== "lost";
            return (
              <li key={b.id} className="bg-background">
                <button
                  type="button"
                  onClick={() => {
                    setOpenId(open ? null : b.id);
                    setEditingId(null);
                  }}
                  className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left hover:bg-card/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-ink">{b.name}</span>
                      <span className="border border-ink/20 px-1.5 py-0.5 text-[10px] tracking-[0.1em] text-ink/60">
                        {BUYER_STATUS[b.status as BuyerStatusKey] ?? b.status}
                      </span>
                      <span className="text-[11px] text-muted-foreground">{BUYER_TYPES[b.buyerType as BuyerTypeKey]?.label ?? b.buyerType}</span>
                    </div>
                    <p className="mt-1.5 truncate text-xs text-muted-foreground">
                      {[b.contactPerson, b.region, b.interestedCategories.map((c) => CATEGORY_MAP[c as CategoryKey]?.name ?? c).join("、")]
                        .filter(Boolean)
                        .join("　·　") || "—"}
                    </p>
                  </div>
                  {b.nextFollowUp && (
                    <span className={cn("flex shrink-0 items-center gap-1.5 text-[11px]", overdue ? "text-destructive" : "text-muted-foreground")}>
                      <CalendarClock className="h-3.5 w-3.5" />
                      {overdue ? "該跟進了 " : "跟進 "}
                      {b.nextFollowUp}
                    </span>
                  )}
                </button>

                {open && (
                  <div className="border-t border-hairline bg-card/40 px-5 py-5">
                    {editing ? (
                      <BuyerEditor initial={toForm(b)} submitLabel="儲存" busy={updateM.isPending} error={error} onSubmit={(f) => void update(b.id, f)} onCancel={() => setEditingId(null)} />
                    ) : (
                      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                        <div className="space-y-4">
                          <div>
                            <p className="text-[11px] tracking-[0.1em] text-muted-foreground">聯繫紀錄與備註</p>
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-[1.9] text-ink/85">{b.notes || "（尚無紀錄）"}</p>
                          </div>
                          {b.budgetNote && (
                            <div>
                              <p className="text-[11px] tracking-[0.1em] text-muted-foreground">預算／規模</p>
                              <p className="mt-1 whitespace-pre-wrap text-sm text-ink/85">{b.budgetNote}</p>
                            </div>
                          )}
                        </div>
                        <div className="space-y-3">
                          {(b.email || b.phone) && (
                            <div>
                              <p className="text-[11px] tracking-[0.1em] text-muted-foreground">聯絡方式</p>
                              {b.email && (
                                <a href={`mailto:${b.email}`} className="mt-1.5 flex items-center gap-2 text-sm text-ochre hover:underline">
                                  <Mail className="h-3.5 w-3.5" />
                                  {b.email}
                                </a>
                              )}
                              {b.phone && (
                                <a href={`tel:${b.phone}`} className="mt-1 flex items-center gap-2 text-sm text-ink/75 hover:text-ochre">
                                  <Phone className="h-3.5 w-3.5" />
                                  {b.phone}
                                </a>
                              )}
                            </div>
                          )}
                          {b.source && <p className="text-[12px] text-muted-foreground">來源：{b.source}</p>}
                          <div>
                            <p className="text-[11px] tracking-[0.1em] text-muted-foreground">開發進度</p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {BUYER_STATUS_KEYS.map((k) => (
                                <button
                                  key={k}
                                  type="button"
                                  onClick={() => updateM.mutate({ id: b.id, data: payload({ ...toForm(b), status: k }) })}
                                  className={cn(
                                    "border px-3 py-1.5 text-[11px] tracking-[0.08em]",
                                    b.status === k ? "border-ochre bg-ochre text-primary-foreground" : "border-input text-ink/65 hover:border-ochre hover:text-ochre",
                                  )}
                                >
                                  {BUYER_STATUS[k]}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="flex gap-2 pt-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(b.id);
                                setError(null);
                              }}
                              className="border border-ink/25 px-4 py-2 text-[12px] tracking-[0.1em] text-ink hover:border-ochre hover:text-ochre"
                            >
                              編輯
                            </button>
                            {!canDelete ? null : confirmId === b.id ? (
                              <button
                                type="button"
                                onClick={() => {
                                  removeM.mutate({ id: b.id });
                                  setConfirmId(null);
                                }}
                                className="inline-flex items-center gap-1.5 bg-destructive px-3 py-2 text-[12px] text-white"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                確定刪除（無法復原）
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmId(b.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-[12px] text-ink/50 hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                刪除
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </AdminLayout>
  );
}
