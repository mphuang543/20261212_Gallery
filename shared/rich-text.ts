// 作品解說的「輕量 Markdown」解析器 —— 後台即時預覽與公開頁共用同一份，
// 所以編輯時看到的排版就是訪客看到的排版。
//
// 支援（刻意只做這五種，足以寫出優美的作品文章）：
//   ## 小標題         ### 更小的標題
//   **粗體**          行內
//   > 引言            整段
//   - 項目            連續的 - 行合成一個清單
//   空白行分段
// 其它一律當純文字，不做 HTML 注入（不解析 raw HTML）。

export type Inline = { text: string; bold: boolean };

export type Block =
  | { type: "h2"; inlines: Inline[] }
  | { type: "h3"; inlines: Inline[] }
  | { type: "p"; inlines: Inline[] }
  | { type: "quote"; inlines: Inline[] }
  | { type: "ul"; items: Inline[][] };

/** 把 **粗體** 切成段落；未閉合的 ** 視為普通文字。 */
export function parseInline(input: string): Inline[] {
  const out: Inline[] = [];
  const parts = input.split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      out.push({ text: part.slice(2, -2), bold: true });
    } else {
      out.push({ text: part, bold: false });
    }
  }
  return out.length ? out : [{ text: "", bold: false }];
}

export function parseRichText(source: string | null | undefined): Block[] {
  const text = (source ?? "").replace(/\r\n/g, "\n").trim();
  if (!text) return [];
  const blocks: Block[] = [];
  const lines = text.split("\n");
  let para: string[] = [];
  let bullets: string[] = [];

  const flushPara = () => {
    if (para.length) {
      blocks.push({ type: "p", inlines: parseInline(para.join(" ").trim()) });
      para = [];
    }
  };
  const flushList = () => {
    if (bullets.length) {
      blocks.push({ type: "ul", items: bullets.map((b) => parseInline(b)) });
      bullets = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }
    const h3 = /^###\s+(.*)$/.exec(line);
    const h2 = /^##\s+(.*)$/.exec(line);
    const quote = /^>\s?(.*)$/.exec(line);
    const bullet = /^[-*]\s+(.*)$/.exec(line);

    if (h2 || h3) {
      flushPara();
      flushList();
      const inlines = parseInline((h2 ?? h3)![1]);
      blocks.push({ type: h2 ? "h2" : "h3", inlines });
      continue;
    }
    if (quote) {
      flushPara();
      flushList();
      blocks.push({ type: "quote", inlines: parseInline(quote[1]) });
      continue;
    }
    if (bullet) {
      flushPara();
      bullets.push(bullet[1]);
      continue;
    }
    flushList();
    para.push(line.trim());
  }
  flushPara();
  flushList();
  return blocks;
}

/** 取純文字摘要（給說明文字、SEO description 用）。 */
export function plainText(source: string | null | undefined, max = 160): string {
  const raw = (source ?? "")
    .replace(/^#{2,3}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return raw.length > max ? `${raw.slice(0, max)}…` : raw;
}
