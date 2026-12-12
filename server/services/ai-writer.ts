// AI 作品文案：依作品資料（與主視覺圖片）產生短介、作品描述長文、策展筆記。
// 直接呼叫 Claude API（Anthropic 官方 SDK），金鑰放在 .env 的 ANTHROPIC_API_KEY。
import { readFile } from "node:fs/promises";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { uploadDir } from "../uploads";

export const AI_MODEL = "claude-opus-5-5";

export class AiNotConfiguredError extends Error {
  constructor() {
    super("尚未設定 AI 金鑰：請在 .env 加上 ANTHROPIC_API_KEY，然後重新啟動網站。");
    this.name = "AiNotConfiguredError";
  }
}

export type ArtworkFacts = {
  title: string;
  subtitle?: string | null;
  categoryLabel: string;
  medium?: string | null;
  dimensions?: string | null;
  year?: number | null;
  edition?: string | null;
  displaySpace?: string | null;
  targetBuyer?: string | null;
  coverImageUrl?: string | null;
  /** 管理者補充給 AI 的重點（創作理念、故事、想強調的地方） */
  notes?: string | null;
  tone: "poetic" | "professional" | "warm";
};

export type ArtworkCopy = {
  summary: string;
  description: string;
  curatorialNote: string;
  musicSuggestion: string;
};

const TONE: Record<ArtworkFacts["tone"], string> = {
  poetic: "詩意、有畫面感，像美術館展覽牆上的文字，但不浮誇",
  professional: "專業、精準，適合給政府單位、建設公司與企業收藏的提案文件",
  warm: "溫暖、親切，讓第一次接觸藝術收藏的人也讀得進去",
};

const SYSTEM = `你是一家台灣畫廊的資深策展文案。畫廊代理一位藝術家，作品分四類：公共藝術（石雕、鋼鐵雕塑、造景）、水彩與油畫、高單價藝術收藏品、量產木雕。
請用繁體中文（台灣用語）撰寫作品文案。只根據提供的資料與圖片描寫，不可捏造得獎紀錄、展覽經歷、收藏單位或價格。資料不足的地方寧可寫得含蓄，也不要編造事實。

description 欄位使用以下輕量格式（其他 Markdown 語法不支援）：
## 小標題、### 更小的標題、**粗體**、> 引言、- 項目清單，空白行分段。
長度約 400–700 字，建議 2–3 個小標題（例如：作品、材質與工法、適合的空間）。`;

const SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string", description: "一句話短介，40 字以內，用在作品卡片" },
    description: { type: "string", description: "完整作品描述文章（輕量格式）" },
    curatorialNote: { type: "string", description: "策展／材質與工法補充，80–150 字" },
    musicSuggestion: { type: "string", description: "建議的配樂風格與樂器，一兩句話，方便挑選配樂" },
  },
  required: ["summary", "description", "curatorialNote", "musicSuggestion"],
  additionalProperties: false,
} as const;

const MEDIA_TYPES: Record<string, "image/jpeg" | "image/png" | "image/webp" | "image/gif"> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

/** 把主視覺轉成 Claude 能讀的圖片區塊；讀不到就略過圖片，只用文字資料。 */
async function imageBlock(url: string | null | undefined): Promise<Anthropic.Beta.BetaImageBlockParam | null> {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return { type: "image", source: { type: "url", url } };
  const m = /^\/uploads\/(\d{4}\/\d{2}\/[a-f0-9]{24})\.(jpg|png|webp|gif)$/.exec(url);
  if (!m) return null;
  try {
    const data = await readFile(path.join(uploadDir(), `${m[1]}.${m[2]}`));
    if (data.length > 5 * 1024 * 1024) return null; // 太大的圖不送，避免超過 API 上限
    return { type: "image", source: { type: "base64", media_type: MEDIA_TYPES[m[2]], data: data.toString("base64") } };
  } catch {
    return null;
  }
}

function factsText(f: ArtworkFacts): string {
  const rows: [string, string | number | null | undefined][] = [
    ["作品名稱", f.title],
    ["副標／系列", f.subtitle],
    ["類別", f.categoryLabel],
    ["媒材", f.medium],
    ["尺寸", f.dimensions],
    ["年份", f.year],
    ["版數", f.edition],
    ["適合的展示空間", f.displaySpace],
    ["銷售對象", f.targetBuyer],
    ["管理者補充", f.notes],
  ];
  return rows
    .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
    .map(([k, v]) => `${k}：${v}`)
    .join("\n");
}

export async function writeArtworkCopy(facts: ArtworkFacts): Promise<ArtworkCopy> {
  if (!process.env.ANTHROPIC_API_KEY) throw new AiNotConfiguredError();
  const client = new Anthropic();

  const image = await imageBlock(facts.coverImageUrl);
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (image) content.push(image);
  content.push({
    type: "text",
    text: `${image ? "上面是作品主視覺。" : ""}作品資料如下：\n${factsText(facts)}\n\n語氣：${TONE[facts.tone]}。請依格式產出文案。`,
  });

  const response = await client.beta.messages.create({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
    system: SYSTEM,
    messages: [{ role: "user", content }],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("AI 無法為這件作品產生文案，請調整補充說明後再試一次。");
  }
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("AI 沒有回傳文案，請再試一次。");
  const parsed = JSON.parse(text.text) as ArtworkCopy;
  return {
    summary: String(parsed.summary ?? "").trim(),
    description: String(parsed.description ?? "").trim(),
    curatorialNote: String(parsed.curatorialNote ?? "").trim(),
    musicSuggestion: String(parsed.musicSuggestion ?? "").trim(),
  };
}
