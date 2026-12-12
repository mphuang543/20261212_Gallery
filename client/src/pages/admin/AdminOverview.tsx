import { Link } from "wouter";
import { usePermission } from "@/_core/usePermission";
import { ArrowRight, Inbox, Plus } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { CATEGORIES, INQUIRY_STATUS, STOCK, type StockKey } from "@shared/gallery";
import { AdminLayout, AdminPageHeader } from "@/components/admin/AdminLayout";
import { EmptyState } from "@/components/site/EmptyState";

export default function AdminOverview() {
  const stats = trpc.admin.artworks.stats.useQuery();
  const perm = usePermission();
  const canInq = perm.can("inquiries");
  const inquiries = trpc.inquiries.list.useQuery(undefined, { enabled: canInq });
  const counts = trpc.inquiries.counts.useQuery(undefined, { enabled: canInq });

  const total = stats.data?.byCategory.reduce((s, r) => s + r.count, 0) ?? 0;
  const published = stats.data?.byPublish.find((r) => r.publishStatus === "published")?.count ?? 0;
  const drafts = stats.data?.byPublish.find((r) => r.publishStatus === "draft")?.count ?? 0;
  const newInquiries = counts.data?.rows.find((r) => r.status === "new")?.count ?? 0;
  const recent = (inquiries.data ?? []).slice(0, 5);

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="總覽"
        title="畫廊現況"
        description="作品數量、上架狀態與最新洽詢。從這裡開始今天的工作。"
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

      {/* 數字 */}
      <div className="mt-8 grid gap-px bg-hairline sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "作品總數", value: total, note: "含草稿與已下架" },
          { label: "已發布", value: published, note: "網站上看得到" },
          { label: "草稿", value: drafts, note: "還沒上架" },
          { label: "新進洽詢", value: newInquiries, note: "待聯繫" },
        ].map((card) => (
          <div key={card.label} className="bg-background px-6 py-7">
            <p className="text-xs tracking-[0.12em] text-muted-foreground">{card.label}</p>
            <p className="mt-3 font-serif text-4xl text-ink">{card.value}</p>
            <p className="mt-2 text-xs text-muted-foreground">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        {/* 分類 */}
        <section>
          <div className="flex items-end justify-between border-b border-hairline pb-3">
            <h2 className="font-serif text-lg text-ink">四類作品分佈</h2>
            <Link to="/admin/artworks" className="text-xs tracking-[0.12em] text-ochre hover:underline">
              管理作品 →
            </Link>
          </div>
          <div className="mt-2">
            {CATEGORIES.map((c) => {
              const n = stats.data?.byCategory.find((r) => r.category === c.key)?.count ?? 0;
              const pct = total ? Math.round((n / total) * 100) : 0;
              return (
                <Link
                  key={c.key}
                  to={`/admin/artworks?category=${c.key}`}
                  className="group flex items-center gap-5 border-b border-hairline py-4 transition-colors hover:bg-background"
                >
                  <span className="w-8 font-serif text-lg text-ochre/50">{c.no}</span>
                  <span className="w-32 shrink-0 text-sm text-ink">{c.name}</span>
                  <span className="h-px flex-1 bg-hairline">
                    <span className="block h-px bg-ochre/60" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="w-10 text-right text-sm text-ink/70">{n}</span>
                </Link>
              );
            })}
          </div>

          <div className="mt-8">
            <h3 className="text-xs tracking-[0.12em] text-muted-foreground">庫存狀態</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {(Object.keys(STOCK) as StockKey[]).map((k) => {
                const n = stats.data?.byStock.find((r) => r.stockStatus === k)?.count ?? 0;
                return (
                  <span
                    key={k}
                    className="border border-hairline bg-background px-3 py-1.5 text-xs text-ink/70"
                  >
                    {STOCK[k].label}
                    <span className="ml-2 text-ink/40">{n}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* 最新洽詢 */}
        <section>
          <div className="flex items-end justify-between border-b border-hairline pb-3">
            <h2 className="font-serif text-lg text-ink">最新洽詢</h2>
            <Link to="/admin/inquiries" className="text-xs tracking-[0.12em] text-ochre hover:underline">
              收件匣 →
            </Link>
          </div>
          {recent.length ? (
            <ul className="mt-2">
              {recent.map((q) => (
                <li key={q.id} className="border-b border-hairline py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm text-ink">
                        {q.name}
                        <span className="ml-2 text-xs text-muted-foreground">{q.email}</span>
                      </p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {q.artwork ? `《${q.artwork.title}》` : "一般洽詢"}　·　{q.message}
                      </p>
                    </div>
                    <span className="shrink-0 border border-hairline px-2 py-0.5 text-[10px] tracking-[0.1em] text-ink/60">
                      {INQUIRY_STATUS[q.status as keyof typeof INQUIRY_STATUS] ?? q.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              className="mt-4"
              eyebrow="洽詢"
              title="還沒有任何洽詢"
              body="訪客在作品頁或聯絡頁送出表單後，會出現在這裡。你可以先確認作品頁的洽詢表單是否正常顯示。"
              action={
                <Link to="/works" className="text-sm text-ochre underline-offset-4 hover:underline">
                  看公開網站 →
                </Link>
              }
            />
          )}
        </section>
      </div>

      {/* 快速入口 */}
      <section className="mt-12 grid gap-px bg-hairline sm:grid-cols-3">
        {[
          { to: "/admin/artworks/new", t: "新增一件作品", b: "六大區塊表單，可先存草稿。", icon: Plus },
          { to: "/admin/artworks", t: "整理作品列表", b: "搜尋、篩選、快速改庫存、複製一筆。", icon: ArrowRight },
          { to: "/admin/inquiries", t: "回覆洽詢", b: "新進、已聯繫、已結案三種狀態。", icon: Inbox },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group bg-background px-6 py-7 transition-colors hover:bg-card"
            >
              <Icon className="h-4 w-4 text-ochre" />
              <p className="mt-4 font-serif text-base text-ink group-hover:text-ochre">{item.t}</p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.b}</p>
            </Link>
          );
        })}
      </section>
    </AdminLayout>
  );
}
