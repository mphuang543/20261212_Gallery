import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { CATEGORIES } from "@shared/gallery";
import { SiteLayout } from "@/components/site/Layout";
import { ArtworkCard } from "@/components/site/ArtworkCard";
import { EmptyState } from "@/components/site/EmptyState";

export default function Home() {
  const featured = trpc.artworks.featured.useQuery();
  const counts = trpc.artworks.counts.useQuery();

  const hero = featured.data?.[0];
  const rest = (featured.data ?? []).slice(1, 5);

  return (
    <SiteLayout>
      {/* ── 開場 ─────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-[1400px] px-5 pt-16 sm:px-8 sm:pt-24">
        <div className="grid items-end gap-10 lg:grid-cols-[1.15fr_1fr]">
          <div className="rise">
            <p className="eyebrow">Lishi Gallery　·　一位藝術家，四條作品線</p>
            <h1 className="mt-6 font-serif text-[2.6rem] leading-[1.22] tracking-[0.02em] text-ink sm:text-[3.6rem] sm:leading-[1.16]">
              石頭留在廣場，
              <br />
              水痕留在紙上。
            </h1>
            <p className="mt-8 max-w-xl text-[15px] leading-[2] text-ink/70">
              我們代理一位藝術家的全部創作：政府與建案的公共藝術、給個人收藏的小尺寸水彩與油畫、
              為收藏家而作的高單價原件，以及支撐畫廊現金流的木雕量產線。
              每一件作品都有它的尺寸、它的位置，和它該去的地方。
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/works"
                className="group inline-flex items-center gap-3 bg-ink px-7 py-3.5 text-[13px] tracking-[0.16em] text-primary-foreground transition-colors hover:bg-ochre"
              >
                進入作品區
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 border border-ink/25 px-7 py-3.5 text-[13px] tracking-[0.16em] text-ink transition-colors hover:border-ochre hover:text-ochre"
              >
                收藏洽詢
              </Link>
            </div>
          </div>

          <div className="rise">
            {hero ? (
              <Link to={`/works/${hero.slug}`} className="group block">
                <div className="plate" style={{ aspectRatio: "4/3" }}>
                  {hero.coverImageUrl && <img src={hero.coverImageUrl} alt={hero.title} />}
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <p className="font-serif text-base text-ink transition-colors group-hover:text-ochre">
                    {hero.title}
                  </p>
                  <p className="shrink-0 text-xs tracking-wide text-muted-foreground">
                    {[hero.year, hero.dimensions].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </Link>
            ) : (
              <div className="plate flex items-center justify-center" style={{ aspectRatio: "4/3" }}>
                <p className="font-serif text-sm text-ink/35">作品圖將在此顯示</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── 四條作品線 ───────────────────────────────────────────────── */}
      <section className="mx-auto mt-28 max-w-[1400px] px-5 sm:px-8">
        <div className="flex items-end justify-between gap-6 border-b border-hairline pb-5">
          <h2 className="font-serif text-2xl text-ink sm:text-3xl">四條作品線</h2>
          <p className="hidden text-xs tracking-[0.14em] text-muted-foreground sm:block">
            依類別分區　·　共 {counts.data?.total ?? 0} 件作品
          </p>
        </div>
        <div className="mt-2">
          {CATEGORIES.map((c) => (
            <Link
              key={c.key}
              to={`/works?category=${c.key}`}
              className="group grid gap-4 border-b border-hairline py-8 transition-colors hover:bg-card/70 sm:grid-cols-[auto_1fr_auto] sm:items-baseline sm:gap-10 sm:px-4"
            >
              <span className="font-serif text-3xl text-ochre/45 transition-colors group-hover:text-ochre sm:text-4xl">
                {c.no}
              </span>
              <div>
                <h3 className="font-serif text-xl text-ink transition-colors group-hover:text-ochre sm:text-2xl">
                  {c.name}
                  <span className="ml-3 text-[11px] tracking-[0.24em] text-muted-foreground">
                    {c.en}
                  </span>
                </h3>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/65">{c.tagline}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {c.scale}　·　{c.audience}
                </p>
              </div>
              <div className="flex items-center gap-4 sm:justify-end">
                <span className="text-xs tracking-[0.14em] text-muted-foreground">
                  {counts.data?.counts?.[c.key] ?? 0} 件
                </span>
                <ArrowRight className="h-4 w-4 text-ink/30 transition-all group-hover:translate-x-1 group-hover:text-ochre" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── 精選 ─────────────────────────────────────────────────────── */}
      <section className="mx-auto mt-28 max-w-[1400px] px-5 sm:px-8">
        <div className="flex items-end justify-between gap-6 border-b border-hairline pb-5">
          <h2 className="font-serif text-2xl text-ink sm:text-3xl">展間精選</h2>
          <Link to="/works" className="text-xs tracking-[0.14em] text-ochre hover:underline">
            看全部作品 →
          </Link>
        </div>

        {featured.isLoading ? (
          <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-secondary" style={{ aspectRatio: "4/5" }} />
                <div className="mt-4 h-3 w-2/3 bg-secondary" />
                <div className="mt-2 h-3 w-1/2 bg-secondary" />
              </div>
            ))}
          </div>
        ) : rest.length ? (
          <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {rest.map((a, i) => (
              <ArtworkCard
                key={a.id}
                artwork={a}
                ratio={i % 3 === 1 ? "3/4" : "4/5"}
                className={i % 3 === 1 ? "lg:mt-12" : undefined}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            className="mt-10"
            eyebrow="展間精選"
            title="還沒有標記為精選的作品"
            body="在後台編輯作品時勾選「首頁精選」，它就會出現在這裡。目前資料庫裡的作品都還沒被標記。"
            action={
              <Link to="/works" className="text-sm text-ochre underline-offset-4 hover:underline">
                先看全部作品 →
              </Link>
            }
          />
        )}
      </section>

      {/* ── 畫廊怎麼運作 ─────────────────────────────────────────────── */}
      <section className="mx-auto mt-28 max-w-[1400px] px-5 sm:px-8">
        <div className="grid gap-12 border-t border-hairline pt-14 md:grid-cols-3">
          {[
            {
              no: "一",
              title: "公共藝術與建案合作",
              body: "從基地條件開始談。石材、耐候鋼、地景配置，含結構技師簽證、吊裝與後續維護計畫。",
            },
            {
              no: "二",
              title: "個人收藏與空間配置",
              body: "小尺寸進家門，大尺寸進大廳。我們會依牆面、光線與動線建議尺寸，必要時安排預約看作品。",
            },
            {
              no: "三",
              title: "收藏家與企業典藏",
              body: "高單價原件附藝術家親簽典藏保證書。可安排工作室參訪，直接看創作過程與未公開作品。",
            },
          ].map((item) => (
            <div key={item.no}>
              <p className="font-serif text-2xl text-ochre/40">{item.no}</p>
              <h3 className="mt-4 font-serif text-lg text-ink">{item.title}</h3>
              <p className="mt-3 text-sm leading-[1.95] text-ink/65">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 收尾 ─────────────────────────────────────────────────────── */}
      <section className="mx-auto mt-28 max-w-[1400px] px-5 sm:px-8">
        <div className="border border-hairline bg-card px-8 py-16 text-center sm:px-16">
          <p className="eyebrow">收藏洽詢</p>
          <h2 className="mx-auto mt-5 max-w-2xl font-serif text-2xl leading-[1.5] text-ink sm:text-3xl">
            想知道某件作品放在你的空間裡會是什麼樣子？
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-[1.95] text-ink/65">
            留下你的需求與空間條件，我們會回覆尺寸建議、價格區間與可預約看作品的時間。
          </p>
          <Link
            to="/contact"
            className="mt-9 inline-flex items-center gap-3 bg-ink px-8 py-3.5 text-[13px] tracking-[0.16em] text-primary-foreground transition-colors hover:bg-ochre"
          >
            填寫洽詢表單
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </SiteLayout>
  );
}
