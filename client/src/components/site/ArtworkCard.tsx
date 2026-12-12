import { Link } from "wouter";
import { CATEGORY_MAP, formatPriceRange, type CategoryKey } from "@shared/gallery";
import { SampleBadge, StockBadge } from "./StatusBadge";
import { cn } from "@/lib/utils";

export interface ArtworkCardData {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  category: string;
  medium: string;
  dimensions: string;
  year?: number | null;
  priceMin?: number | null;
  priceMax?: number | null;
  stockStatus: string;
  coverImageUrl?: string | null;
  isSample?: boolean;
}

/** 作品卡：圖在上、字在下，沒有卡片邊框與陰影 —— 讓作品自己站著。 */
export function ArtworkCard({
  artwork,
  ratio = "4/5",
  className,
}: {
  artwork: ArtworkCardData;
  ratio?: string;
  className?: string;
}) {
  const cat = CATEGORY_MAP[artwork.category as CategoryKey];
  return (
    <Link to={`/works/${artwork.slug}`} className={cn("group block", className)}>
      <div className="plate relative" style={{ aspectRatio: ratio }}>
        {artwork.coverImageUrl ? (
          <img src={artwork.coverImageUrl} alt={artwork.title} loading="lazy" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="font-serif text-sm text-ink/30">尚無主視覺</span>
          </div>
        )}
        <div className="absolute left-0 top-0 flex gap-1 p-3">
          {artwork.isSample && <SampleBadge className="bg-stone/85 backdrop-blur-sm" />}
        </div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">{cat ? `${cat.no} ${cat.name}` : artwork.category}</p>
          <h3 className="mt-2 font-serif text-lg leading-snug text-ink transition-colors group-hover:text-ochre">
            {artwork.title}
          </h3>
          {artwork.subtitle && (
            <p className="mt-1 truncate text-sm text-muted-foreground">{artwork.subtitle}</p>
          )}
          <p className="mt-2 text-xs tracking-wide text-muted-foreground">
            {[artwork.year, artwork.medium, artwork.dimensions].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <StockBadge status={artwork.stockStatus} />
          <p className="mt-2 text-xs text-ink/60">
            {formatPriceRange(artwork.priceMin, artwork.priceMax)}
          </p>
        </div>
      </div>
    </Link>
  );
}
