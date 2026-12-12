import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Mail, Phone, UserPlus } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { usePermission } from "@/_core/usePermission";
import { INQUIRY_STATUS, INQUIRY_STATUS_KEYS, INTENTS, type InquiryStatusKey, type IntentKey } from "@shared/gallery";
import { AdminLayout, AdminPageHeader } from "@/components/admin/AdminLayout";
import { EmptyState } from "@/components/site/EmptyState";
import { cn } from "@/lib/utils";

export default function AdminInquiries() {
  const [status, setStatus] = useState<InquiryStatusKey | "">("");
  const [openId, setOpenId] = useState<string | null>(null);
  const utils = trpc.useUtils();

  const list = trpc.inquiries.list.useQuery({ status: status || undefined });
  const counts = trpc.inquiries.counts.useQuery();

  const setStatusM = trpc.inquiries.setStatus.useMutation({
    onSuccess: () => {
      void utils.inquiries.list.invalidate();
      void utils.inquiries.counts.invalidate();
    },
  });

  const [, navigate] = useLocation();
  const canBuyers = usePermission().can("buyers");
  const toBuyer = trpc.buyers.fromInquiry.useMutation({
    onSuccess: () => {
      void utils.buyers.list.invalidate();
      void utils.buyers.counts.invalidate();
      navigate("/admin/buyers");
    },
  });

  const rows = list.data ?? [];
  const total = counts.data?.total ?? 0;

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="洽詢收件匣"
        title="收藏洽詢"
        description="訪客從作品頁或聯絡頁送出的洽詢。平台不會自動寄信，請依留下的 email 或電話主動聯繫。"
      />

      <div className="mt-7 flex flex-wrap items-center gap-2 border-b border-hairline pb-4">
        <button
          type="button"
          onClick={() => setStatus("")}
          className={cn(
            "px-4 py-2 text-[12px] tracking-[0.1em] transition-colors",
            status === "" ? "bg-ink text-primary-foreground" : "text-ink/60 hover:text-ink",
          )}
        >
          全部 <span className="ml-1 opacity-60">{total}</span>
        </button>
        {INQUIRY_STATUS_KEYS.map((k) => {
          const n = counts.data?.rows.find((r) => r.status === k)?.count ?? 0;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setStatus(k)}
              className={cn(
                "px-4 py-2 text-[12px] tracking-[0.1em] transition-colors",
                status === k ? "bg-ink text-primary-foreground" : "text-ink/60 hover:text-ink",
              )}
            >
              {INQUIRY_STATUS[k]} <span className="ml-1 opacity-60">{n}</span>
            </button>
          );
        })}
      </div>

      {list.isLoading ? (
        <div className="mt-4 space-y-px bg-hairline">
          {[0, 1, 2].map((i) => (
            <div key={i} className="animate-pulse bg-background p-5">
              <div className="h-3 w-1/4 bg-secondary" />
              <div className="mt-2 h-3 w-1/2 bg-secondary" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          className="mt-6"
          eyebrow="洽詢"
          title={status ? `沒有「${INQUIRY_STATUS[status]}」的洽詢` : "收件匣是空的"}
          body={
            status
              ? "切換到其他狀態，或看全部洽詢。"
              : "訪客在作品頁或聯絡頁送出表單後，會出現在這裡。你可以先到網站確認洽詢表單是否正常顯示。"
          }
          action={
            <Link to="/works" className="text-sm text-ochre underline-offset-4 hover:underline">
              看公開網站 →
            </Link>
          }
        />
      ) : (
        <ul className="mt-4 space-y-px bg-hairline">
          {rows.map((q) => {
            const open = openId === q.id;
            return (
              <li key={q.id} className="bg-background">
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : q.id)}
                  className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-card/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-ink">{q.name}</span>
                      <span
                        className={cn(
                          "border px-1.5 py-0.5 text-[10px] tracking-[0.1em]",
                          q.status === "new"
                            ? "border-ochre/50 text-ochre"
                            : q.status === "contacted"
                              ? "border-ink/25 text-ink/60"
                              : "border-ink/15 text-ink/40",
                        )}
                      >
                        {INQUIRY_STATUS[q.status as InquiryStatusKey] ?? q.status}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {INTENTS[q.intent as IntentKey] ?? q.intent}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs text-muted-foreground">
                      {q.artwork ? `《${q.artwork.title}》　·　` : "一般洽詢　·　"}
                      {q.message}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(q.createdAt).toLocaleDateString("zh-TW", {
                        month: "2-digit",
                        day: "2-digit",
                      })}
                    </p>
                  </div>
                </button>

                {open && (
                  <div className="border-t border-hairline bg-card/40 px-5 py-5">
                    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                      <div>
                        <p className="text-[11px] tracking-[0.1em] text-muted-foreground">洽詢內容</p>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-[1.95] text-ink/85">
                          {q.message}
                        </p>
                        {q.artwork && (
                          <p className="mt-4 text-xs text-muted-foreground">
                            對應作品：
                            <Link
                              to={`/admin/artworks/${q.artworkId}`}
                              className="text-ochre hover:underline"
                            >
                              《{q.artwork.title}》
                            </Link>
                          </p>
                        )}
                      </div>
                      <div className="space-y-3">
                        <div>
                          <p className="text-[11px] tracking-[0.1em] text-muted-foreground">聯絡方式</p>
                          <a
                            href={`mailto:${q.email}`}
                            className="mt-1.5 flex items-center gap-2 text-sm text-ochre hover:underline"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            {q.email}
                          </a>
                          {q.phone && (
                            <a
                              href={`tel:${q.phone}`}
                              className="mt-1 flex items-center gap-2 text-sm text-ink/75 hover:text-ochre"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              {q.phone}
                            </a>
                          )}
                        </div>
                        <div>
                          <p className="text-[11px] tracking-[0.1em] text-muted-foreground">狀態</p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {INQUIRY_STATUS_KEYS.map((k) => (
                              <button
                                key={k}
                                type="button"
                                onClick={() => setStatusM.mutate({ id: q.id, status: k })}
                                className={cn(
                                  "border px-3 py-1.5 text-[11px] tracking-[0.08em] transition-colors",
                                  q.status === k
                                    ? "border-ochre bg-ochre text-primary-foreground"
                                    : "border-input text-ink/65 hover:border-ochre hover:text-ochre",
                                )}
                              >
                                {INQUIRY_STATUS[k]}
                              </button>
                            ))}
                          </div>
                        </div>
                        {canBuyers && (
                        <button
                          type="button"
                          disabled={toBuyer.isPending}
                          onClick={() => toBuyer.mutate({ inquiryId: q.id })}
                          className="inline-flex items-center gap-2 border border-ochre/50 px-3 py-1.5 text-[11px] tracking-[0.08em] text-ochre hover:bg-ochre hover:text-primary-foreground disabled:opacity-50"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          加入買家名單
                        </button>
                        )}
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                          收到時間：{new Date(q.createdAt).toLocaleString("zh-TW")}
                        </p>
                      </div>
                    </div>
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
