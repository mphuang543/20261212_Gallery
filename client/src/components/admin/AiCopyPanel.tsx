import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { RichText } from "@/components/site/RichText";
import type { CategoryKey } from "@shared/gallery";

type Tone = "poetic" | "professional" | "warm";

const TONES: { k: Tone; label: string }[] = [
  { k: "poetic", label: "詩意（展覽牆文字）" },
  { k: "professional", label: "專業（提案給政府／建商）" },
  { k: "warm", label: "溫暖親切（一般收藏者）" },
];

export type AiCopyFacts = {
  title: string;
  subtitle: string;
  category: CategoryKey;
  medium: string;
  dimensions: string;
  year: string;
  edition: string;
  displaySpace: string;
  targetBuyer: string;
  coverImageUrl: string | null;
};

export type AiCopyResult = {
  summary: string;
  description: string;
  curatorialNote: string;
  musicSuggestion: string;
};

const orNull = (v: string) => (v.trim() ? v.trim() : null);

/**
 * AI 撰寫作品文案：依目前表單上的資料（與主視覺圖片）產生短介、長文與策展筆記。
 * 產生結果先預覽，按「套用」才會填入表單；仍需按「儲存」才會寫進資料庫。
 */
export function AiCopyPanel({ facts, onApply }: { facts: AiCopyFacts; onApply: (r: AiCopyResult) => void }) {
  const status = trpc.ai.status.useQuery();
  const write = trpc.ai.writeCopy.useMutation();
  const [notes, setNotes] = useState("");
  const [tone, setTone] = useState<Tone>("poetic");
  const [result, setResult] = useState<AiCopyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setError(null);
    if (!facts.title.trim()) {
      setError("請先在「基本資料」填寫作品名稱。");
      return;
    }
    try {
      const year = Number(facts.year);
      const r = await write.mutateAsync({
        title: facts.title.trim(),
        subtitle: orNull(facts.subtitle),
        category: facts.category,
        medium: orNull(facts.medium),
        dimensions: orNull(facts.dimensions),
        year: facts.year.trim() && Number.isInteger(year) ? year : null,
        edition: orNull(facts.edition),
        displaySpace: orNull(facts.displaySpace),
        targetBuyer: orNull(facts.targetBuyer),
        coverImageUrl: facts.coverImageUrl,
        notes: orNull(notes),
        tone,
      });
      setResult(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI 文案產生失敗");
    }
  }

  const notConfigured = status.data && !status.data.configured;

  return (
    <div className="mb-6 border border-ochre/40 bg-card/70 px-5 py-5">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-ochre" />
        <p className="text-sm text-ink">AI 撰寫文案</p>
      </div>
      <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
        依上方的作品資料{facts.coverImageUrl ? "與主視覺圖片" : ""}
        ，產生一句話短介、作品描述長文、策展筆記與配樂建議。先預覽，滿意再套用。
      </p>

      {notConfigured ? (
        <p className="mt-4 border border-dashed border-hairline px-4 py-3 text-[12px] leading-relaxed text-ink/70">
          尚未設定 AI 金鑰。請在專案資料夾的 <code>.env</code> 加上一行 <code>ANTHROPIC_API_KEY=你的金鑰</code>
          ，然後重新啟動網站（金鑰可在 console.anthropic.com 申請）。
        </p>
      ) : (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_14rem]">
            <div>
              <label htmlFor="ai-notes" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
                給 AI 的補充（選填）
              </label>
              <textarea
                id="ai-notes"
                rows={3}
                className="field resize-y"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="例如：靈感來自花蓮海岸的潮汐；想強調手工鑿切的痕跡；預計放在建案一樓大廳。"
              />
            </div>
            <div>
              <label htmlFor="ai-tone" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
                語氣
              </label>
              <select id="ai-tone" className="field" value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
                {TONES.map((t) => (
                  <option key={t.k} value={t.k}>
                    {t.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={write.isPending}
                onClick={() => void generate()}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 bg-ochre px-4 py-2.5 text-[12px] tracking-[0.1em] text-primary-foreground transition-colors hover:bg-ink disabled:opacity-50"
              >
                {write.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {write.isPending ? "撰寫中，約需 20–60 秒…" : result ? "重新產生" : "產生文案"}
              </button>
            </div>
          </div>
          {error && <p className="mt-3 text-[12px] text-destructive">{error}</p>}
        </>
      )}

      {result && (
        <div className="mt-5 space-y-4 border-t border-hairline pt-5">
          <div>
            <p className="text-[11px] tracking-[0.1em] text-muted-foreground">一句話短介</p>
            <p className="mt-1 font-serif text-lg text-ink">{result.summary}</p>
          </div>
          <div>
            <p className="text-[11px] tracking-[0.1em] text-muted-foreground">作品描述</p>
            <div className="rich-text mt-2 max-h-80 overflow-y-auto border border-hairline bg-background px-4 py-3">
              <RichText source={result.description} />
            </div>
          </div>
          <div>
            <p className="text-[11px] tracking-[0.1em] text-muted-foreground">策展筆記</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/80">{result.curatorialNote}</p>
          </div>
          {result.musicSuggestion && (
            <div>
              <p className="text-[11px] tracking-[0.1em] text-muted-foreground">配樂建議（挑選配樂時參考）</p>
              <p className="mt-1 text-sm leading-relaxed text-ink/80">{result.musicSuggestion}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onApply(result);
                setResult(null);
              }}
              className="bg-ink px-5 py-2.5 text-[12px] tracking-[0.1em] text-primary-foreground hover:bg-ochre"
            >
              套用到表單（會取代目前的短介、描述與策展筆記）
            </button>
            <button
              type="button"
              onClick={() => setResult(null)}
              className="border border-ink/25 px-5 py-2.5 text-[12px] tracking-[0.1em] text-ink hover:border-ochre hover:text-ochre"
            >
              捨棄
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
