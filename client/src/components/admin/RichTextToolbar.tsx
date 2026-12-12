import { useRef } from "react";
import { Bold, Heading2, Heading3, List, Quote } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * 作品解說的簡易編輯工具：粗體、標題、段落、項目符號、引言。
 * 它不接管 textarea 的內容，只把對應的 Markdown 記號插到游標位置，
 * 所以使用者隨時可以直接手打，不會被編輯器卡住。
 */
export function RichTextToolbar({
  value,
  onChange,
  textareaRef,
}: {
  value: string;
  onChange: (next: string) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const lastRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  function apply(kind: "bold" | "h2" | "h3" | "ul" | "quote") {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : lastRef.current.start;
    const end = el ? el.selectionEnd : lastRef.current.end;
    const before = value.slice(0, start);
    const selected = value.slice(start, end);
    const after = value.slice(end);

    let next = value;
    let caret = end;

    if (kind === "bold") {
      const text = selected || "粗體文字";
      next = `${before}**${text}**${after}`;
      caret = start + 2 + text.length + 2;
    } else {
      // 區塊型：把記號加在「目前這一行的開頭」
      const lineStart = before.lastIndexOf("\n") + 1;
      const prefix = kind === "h2" ? "## " : kind === "h3" ? "### " : kind === "quote" ? "> " : "- ";
      const head = value.slice(0, lineStart);
      const rest = value.slice(lineStart);

      if (kind === "ul") {
        // 項目符號：選取範圍的每一行都加上 -
        const block = rest.slice(0, Math.max(0, end - lineStart)) || "";
        const lines = block.split("\n");
        const prefixed = lines.map((l) => (l.startsWith("- ") ? l : `- ${l}`)).join("\n");
        next = `${head}${prefixed}${rest.slice(block.length)}`;
        caret = lineStart + prefixed.length;
      } else {
        next = `${head}${prefix}${rest}`;
        caret = start + prefix.length;
      }
    }

    onChange(next);
    requestAnimationFrame(() => {
      const node = textareaRef.current;
      if (!node) return;
      node.focus();
      node.setSelectionRange(caret, caret);
    });
  }

  const tools = [
    { key: "bold" as const, label: "粗體", icon: Bold, hint: "**粗體**" },
    { key: "h2" as const, label: "大標題", icon: Heading2, hint: "## 標題" },
    { key: "h3" as const, label: "小標題", icon: Heading3, hint: "### 標題" },
    { key: "ul" as const, label: "項目符號", icon: List, hint: "- 項目" },
    { key: "quote" as const, label: "引言", icon: Quote, hint: "> 引言" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1 border border-b-0 border-input bg-secondary/60 px-2 py-1.5">
      {tools.map((t) => {
        const Icon = t.icon;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => apply(t.key)}
            title={`${t.label}（${t.hint}）`}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] text-ink/70 transition-colors hover:bg-background hover:text-ochre",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        );
      })}
      <span className="ml-auto hidden pr-1 text-[11px] text-muted-foreground sm:block">
        空白行分段
      </span>
    </div>
  );
}
