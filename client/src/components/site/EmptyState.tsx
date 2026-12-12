import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** 設計過的空狀態：說明這是什麼、為什麼空、下一步可以做什麼。 */
export function EmptyState({
  eyebrow,
  title,
  body,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  body: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-4 border border-dashed border-hairline bg-card/60 px-8 py-14",
        className,
      )}
    >
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h3 className="font-serif text-xl text-ink">{title}</h3>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{body}</p>
      {action}
    </div>
  );
}
