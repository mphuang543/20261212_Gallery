import { STOCK, type StockKey } from "@shared/gallery";
import { cn } from "@/lib/utils";

const TONE: Record<string, string> = {
  open: "border-ochre/40 text-ochre",
  hold: "border-ink/25 text-ink/70",
  closed: "border-ink/15 text-ink/40",
  order: "border-ochre/30 text-ochre/80",
  off: "border-ink/10 text-ink/30",
};

/** 庫存狀態：細框小字，不用色塊，避免搶走作品的顏色。 */
export function StockBadge({ status, className }: { status: string; className?: string }) {
  const meta = STOCK[status as StockKey];
  if (!meta) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center border px-2 py-[3px] text-[10px] font-medium tracking-[0.18em]",
        TONE[meta.tone] ?? TONE.open,
        className,
      )}
    >
      {meta.label}
    </span>
  );
}

/** 範例資料標籤 —— 讓訪客與我們自己都一眼看出這筆還沒換成真實作品。 */
export function SampleBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center border border-dashed border-ink/30 px-2 py-[3px] text-[10px] tracking-[0.18em] text-ink/45",
        className,
      )}
      title="這是範例資料，之後會替換成真實作品"
    >
      範例
    </span>
  );
}
