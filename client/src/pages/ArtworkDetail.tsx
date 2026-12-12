import { useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { CATEGORY_MAP, formatPriceRange, metaLine, type CategoryKey } from "@shared/gallery";
import { SiteLayout } from "@/components/site/Layout";
import { RichText } from "@/components/site/RichText";
import { AudioPlayer } from "@/components/site/AudioPlayer";
import { InquiryForm } from "@/components/site/InquiryForm";
import { SampleBadge, StockBadge } from "@/components/site/StatusBadge";
import { ArtworkCard } from "@/components/site/ArtworkCard";
import { EmptyState } from "@/components/site/EmptyState";
import { cn } from "@/lib/utils";

export default function ArtworkDetail() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug ?? "";
  const detail = trpc.artworks.bySlug.useQuery({ slug }, { enabled: Boolean(slug) });
  const related = trpc.artworks.related.useQuery(
    { category: detail.data?.category ?? "", excludeId: detail.data?.id ?? "00000000-0000-0000-0000-000000000000" },
    { enabled: Boolean(detail.data) },
  );

  const [activeImage, setActiveImage] = useState(0);

  if (detail.isLoading) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-[1400px] animate-pulse px-5 py-20 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
            <div className="bg-secondary" style={{ aspectRatio: "4/3" }} />
            <div className="space-y-4">
              <div className="h-3 w-1/3 bg-secondary" />
              <div className="h-8 w-2/3 bg-secondary" />
              <div className="h-3 w-full bg-secondary" />
              <div className="h-3 w-5/6 bg-secondary" />
            </div>
          </div>
        </div>
      </SiteLayout>
    );
  }

  if (detail.isError || !detail.data) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8">
          <EmptyState
            eyebrow="作品"
            title="找不到這件作品"
            body="它可能已下架，或網址有誤。你可以回到作品區，依類別重新瀏覽。"
            action={
              <Link to="/works" className="text-sm text-ochre underline-offset-4 hover:underline">
                回到作品區 →
              </Link>
            }
          />
        </div>
      </SiteLayout>
    );
  }

  const a = detail.data;
  const cat = CATEGORY_MAP[a.category as CategoryKey];
  const gallery = [a.coverImageUrl, ...(a.imageUrls ?? [])].filter(
    (u, i, arr): u is string => Boolean(u) && arr.indexOf(u) === i,
  );
  const current = gallery[activeImage] ?? gallery[0];

  return (
    <SiteLayout>
      <div className="mx-auto max-w-[1400px] px-5 pt-8 sm:px-8">
        <Link
          to="/works"
          className="inline-flex items-center gap-2 text-xs tracking-[0.14em] text-muted-foreground transition-colors hover:text-ochre"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          作品區
        </Link>
      </div>

      {/* ── 主視覺 + 基本資料 ─────────────────────────────────────────── */}
      <section className="mx-auto mt-8 max-w-[1400px] px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
          <div>
            <div className="plate" style={{ aspectRatio: "4/3" }}>
              {current ? (
                <img src={current} alt={a.title} />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <span className="font-serif text-sm text-ink/30">尚無作品圖</span>
                </div>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-3">
                {gallery.map((url, i) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={cn(
                      "plate aspect-square border transition-opacity",
                      i === activeImage ? "border-ochre opacity-100" : "border-transparent opacity-60 hover:opacity-100",
                    )}
                    aria-label={`看第 ${i + 1} 張圖`}
                  >
                    <img src={url} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">{cat ? `${cat.no} ${cat.name}` : a.category}</p>
              {a.isSample && <SampleBadge />}
            </div>
            <h1 className="mt-4 font-serif text-[2rem] leading-[1.3] text-ink sm:text-[2.6rem]">
              {a.title}
            </h1>
            {a.subtitle && (
              <p className="mt-3 font-serif text-lg leading-relaxed text-ink/60">{a.subtitle}</p>
            )}

            <p className="mt-6 text-[15px] leading-[1.95] text-ink/75">{a.summary}</p>

            <dl className="mt-9 divide-y divide-hairline border-y border-hairline">
              {[
                { k: "媒材", v: a.medium },
                { k: "尺寸", v: a.dimensions },
                { k: "年份", v: a.year ? String(a.year) : null },
                { k: "版數", v: a.edition },
                { k: "適合展示空間", v: a.displaySpace },
                { k: "銷售對象", v: a.targetBuyer },
              ]
                .filter((row) => row.v)
                .map((row) => (
                  <div key={row.k} className="grid grid-cols-[7.5rem_1fr] gap-4 py-3">
                    <dt className="text-xs tracking-[0.12em] text-muted-foreground">{row.k}</dt>
                    <dd className="text-sm leading-relaxed text-ink/85">{row.v}</dd>
                  </div>
                ))}
            </dl>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs tracking-[0.12em] text-muted-foreground">價格區間</p>
                <p className="mt-1 font-serif text-xl text-ink">
                  {formatPriceRange(a.priceMin, a.priceMax)}
                </p>
                {a.priceNote && (
                  <p className="mt-1 text-xs text-muted-foreground">{a.priceNote}</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <StockBadge status={a.stockStatus} />
                {a.stockQuantity != null && (
                  <p className="text-xs tracking-[0.08em] text-muted-foreground">
                    {a.stockQuantity > 0 ? `現貨 ${a.stockQuantity} 件` : "暫時缺貨，可預訂"}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-8">
              <AudioPlayer key={a.musicUrl ?? ""} url={a.musicUrl} title={a.musicTitle} />
            </div>

            <a
              href="#inquiry"
              className="mt-8 inline-flex w-full items-center justify-center gap-3 bg-ink px-7 py-3.5 text-[13px] tracking-[0.16em] text-primary-foreground transition-colors hover:bg-ochre"
            >
              收藏洽詢
              <ArrowRight className="h-4 w-4" />
            </a>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              {metaLine([a.year, a.medium, a.dimensions])}
            </p>
          </div>
        </div>
      </section>

      {/* ── 作品解說 ─────────────────────────────────────────────────── */}
      <section className="mx-auto mt-24 max-w-[1400px] px-5 sm:px-8">
        <div className="grid gap-12 border-t border-hairline pt-14 lg:grid-cols-[1fr_2fr] lg:gap-20">
          <div>
            <p className="eyebrow">作品解說</p>
            <h2 className="mt-4 font-serif text-2xl leading-[1.5] text-ink">
              關於這件作品
            </h2>
            {a.curatorialNote && (
              <div className="mt-8 border-l-2 border-ochre/40 pl-5">
                <p className="eyebrow">策展補充</p>
                <p className="mt-2 text-sm leading-[1.95] text-ink/70">{a.curatorialNote}</p>
              </div>
            )}
          </div>
          <div>
            {a.description ? (
              <RichText source={a.description} />
            ) : (
              <p className="text-sm leading-[1.95] text-muted-foreground">
                這件作品的完整解說還在撰寫中。若你想先了解創作背景，歡迎直接送出洽詢。
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ── 洽詢 ─────────────────────────────────────────────────────── */}
      <section id="inquiry" className="mx-auto mt-24 max-w-[1400px] scroll-mt-24 px-5 sm:px-8">
        <div className="grid gap-12 border-t border-hairline pt-14 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div>
            <p className="eyebrow">收藏洽詢</p>
            <h2 className="mt-4 font-serif text-2xl leading-[1.5] text-ink">
              對《{a.title}》有興趣？
            </h2>
            <p className="mt-5 text-sm leading-[1.95] text-ink/70">
              留下你的需求與空間條件，我們會回覆尺寸建議、價格區間與可預約看作品的時間。
              若這是一件公共藝術作品，請在洽詢類型選擇「公共藝術專案」，並簡述基地條件。
            </p>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
              送出後由畫廊後台接收，不會自動寄確認信。
            </p>
          </div>
          <InquiryForm
            artworkId={a.id}
            artworkTitle={a.title}
            defaultIntent={a.category === "public_art" ? "public_art" : "collect"}
          />
        </div>
      </section>

      {/* ── 同類作品 ─────────────────────────────────────────────────── */}
      {related.data && related.data.length > 0 && (
        <section className="mx-auto mt-24 max-w-[1400px] px-5 sm:px-8">
          <div className="flex items-end justify-between gap-6 border-b border-hairline pb-5">
            <h2 className="font-serif text-xl text-ink sm:text-2xl">同類作品</h2>
            <Link
              to={`/works?category=${a.category}`}
              className="text-xs tracking-[0.14em] text-ochre hover:underline"
            >
              看整個分區 →
            </Link>
          </div>
          <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {related.data.map((r) => (
              <ArtworkCard key={r.id} artwork={r} ratio="4/5" />
            ))}
          </div>
        </section>
      )}
    </SiteLayout>
  );
}
