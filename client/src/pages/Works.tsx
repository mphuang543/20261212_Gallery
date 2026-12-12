import { useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { trpc } from "@/_core/trpc";
import { CATEGORIES, CATEGORY_MAP, type CategoryKey } from "@shared/gallery";
import { SiteLayout } from "@/components/site/Layout";
import { ArtworkCard } from "@/components/site/ArtworkCard";
import { EmptyState } from "@/components/site/EmptyState";
import { cn } from "@/lib/utils";

/** 不規則網格：每件作品依序拿到不同的高度與位移，避免排成整齊的表格。 */
const RATIOS = ["4/5", "3/4", "1/1", "4/5", "5/6", "3/4"];
const OFFSETS = ["", "sm:mt-10", "", "sm:mt-16", "", "sm:mt-6"];

export default function Works() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const initial = params.get("category");
  const [active, setActive] = useState<CategoryKey | "all">(
    initial && CATEGORY_MAP[initial as CategoryKey] ? (initial as CategoryKey) : "all",
  );

  const list = trpc.artworks.list.useQuery();
  const counts = trpc.artworks.counts.useQuery();

  const grouped = useMemo(() => {
    const rows = list.data ?? [];
    return CATEGORIES.map((c) => ({ meta: c, items: rows.filter((r) => r.category === c.key) }));
  }, [list.data]);

  const visible = active === "all" ? grouped : grouped.filter((g) => g.meta.key === active);

  return (
    <SiteLayout>
      <section className="mx-auto max-w-[1400px] px-5 pt-16 sm:px-8 sm:pt-20">
        <p className="eyebrow">作品</p>
        <h1 className="mt-5 max-w-3xl font-serif text-[2.2rem] leading-[1.3] text-ink sm:text-[3rem]">
          四條作品線，四種尺度
        </h1>
        <p className="mt-6 max-w-2xl text-[15px] leading-[2] text-ink/70">
          公共藝術依基地條件重新丈量；水彩與油畫分小尺寸與大尺寸；收藏品是為收藏家而作的原件；
          木雕則以量支撐畫廊的現金流。點開任一件作品，可以讀完整解說、聽配樂、送出收藏洽詢。
        </p>

        {/* 分區切換 */}
        <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-y border-hairline py-4">
          <button
            type="button"
            onClick={() => setActive("all")}
            className={cn(
              "text-[13px] tracking-[0.14em] transition-colors",
              active === "all" ? "text-ochre" : "text-ink/55 hover:text-ink",
            )}
          >
            全部　<span className="text-[11px] text-muted-foreground">{counts.data?.total ?? 0}</span>
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setActive(c.key)}
              className={cn(
                "text-[13px] tracking-[0.14em] transition-colors",
                active === c.key ? "text-ochre" : "text-ink/55 hover:text-ink",
              )}
            >
              {c.no}　{c.name}
              <span className="ml-2 text-[11px] text-muted-foreground">
                {counts.data?.counts?.[c.key] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </section>

      {list.isLoading && (
        <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
          <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-secondary" style={{ aspectRatio: "4/5" }} />
                <div className="mt-4 h-3 w-2/3 bg-secondary" />
                <div className="mt-2 h-3 w-1/2 bg-secondary" />
              </div>
            ))}
          </div>
        </section>
      )}

      {list.isError && (
        <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
          <EmptyState
            eyebrow="載入失敗"
            title="作品暫時讀不到"
            body="資料庫連線出了問題，請重新整理頁面。若持續發生，請由後台確認服務狀態。"
          />
        </section>
      )}

      {list.data &&
        visible.map((group) => (
          <section key={group.meta.key} className="mx-auto max-w-[1400px] px-5 pt-20 sm:px-8">
            <div className="grid gap-6 border-b border-hairline pb-6 md:grid-cols-[auto_1fr] md:items-baseline md:gap-12">
              <p className="font-serif text-4xl text-ochre/40 sm:text-5xl">{group.meta.no}</p>
              <div>
                <h2 className="font-serif text-2xl text-ink sm:text-3xl">
                  {group.meta.name}
                  <span className="ml-3 text-[11px] tracking-[0.24em] text-muted-foreground">
                    {group.meta.en}
                  </span>
                </h2>
                <p className="mt-3 max-w-3xl text-sm leading-[1.95] text-ink/65">{group.meta.blurb}</p>
                <p className="mt-3 text-xs tracking-wide text-muted-foreground">
                  尺度：{group.meta.scale}　·　銷售對象：{group.meta.audience}
                </p>
              </div>
            </div>

            {group.items.length ? (
              <div className="mt-12 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((a, i) => (
                  <ArtworkCard
                    key={a.id}
                    artwork={a}
                    ratio={RATIOS[i % RATIOS.length]}
                    className={OFFSETS[i % OFFSETS.length] || undefined}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                className="mt-12"
                eyebrow={`${group.meta.no} ${group.meta.name}`}
                title="這個分區目前還沒有上架作品"
                body="作品在後台建立後，把「上架狀態」設為已發布，就會出現在這裡。草稿與已下架的作品只有後台看得到。"
                action={
                  <Link to="/contact" className="text-sm text-ochre underline-offset-4 hover:underline">
                    想先了解這個分區？與我們聯繫 →
                  </Link>
                }
              />
            )}
          </section>
        ))}

      {list.data && list.data.length === 0 && (
        <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
          <EmptyState
            eyebrow="作品"
            title="資料庫裡還沒有任何已發布的作品"
            body="這是全新的資料庫。請由後台新增第一件作品，或把現有草稿改為已發布。"
            action={
              <Link to="/login" className="text-sm text-ochre underline-offset-4 hover:underline">
                前往後台 →
              </Link>
            }
          />
        </section>
      )}
    </SiteLayout>
  );
}
