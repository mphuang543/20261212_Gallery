import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { INTENTS, INTENT_KEYS, type IntentKey } from "@shared/gallery";
import { cn } from "@/lib/utils";

/**
 * 收藏洽詢表單。
 * 送出後只說「已收到，我們會由後台與您聯繫」—— 平台沒有寄信能力，
 * 所以畫面上不會出現「已寄確認信」這種不存在的承諾。
 */
export function InquiryForm({
  artworkId,
  artworkTitle,
  defaultIntent = "collect",
  compact = false,
}: {
  artworkId?: string | null;
  artworkTitle?: string;
  defaultIntent?: IntentKey;
  compact?: boolean;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [intent, setIntent] = useState<IntentKey>(defaultIntent);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  const create = trpc.inquiries.create.useMutation();

  function validate() {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "請填寫姓名或單位";
    if (!email.trim()) next.email = "請填寫 email";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "這個 email 格式看起來不對";
    if (message.trim().length < 5) next.message = "請多寫幾個字，讓我們知道怎麼幫您";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validate()) return;
    try {
      await create.mutateAsync({
        artworkId: artworkId ?? null,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        intent,
        message: message.trim(),
      });
      setSent(true);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "送出失敗，請稍後再試一次。" });
    }
  }

  if (sent) {
    return (
      <div className="border border-ochre/40 bg-card px-7 py-10">
        <div className="flex h-10 w-10 items-center justify-center border border-ochre text-ochre">
          <Check className="h-5 w-5" />
        </div>
        <h3 className="mt-5 font-serif text-xl text-ink">已收到您的洽詢</h3>
        <p className="mt-3 max-w-md text-sm leading-[1.95] text-ink/70">
          我們會由後台與您聯繫。若您留下的是電話，我們會優先以電話回覆；
          若是 email，請留意來自畫廊的來信。
        </p>
        {artworkTitle && (
          <p className="mt-4 text-xs tracking-wide text-muted-foreground">
            洽詢作品：{artworkTitle}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setSent(false);
            setMessage("");
          }}
          className="mt-6 text-sm text-ochre underline-offset-4 hover:underline"
        >
          再送一筆洽詢
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className={cn("space-y-5", compact && "space-y-4")}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="inq-name" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
            姓名／單位 <span className="text-ochre">*</span>
          </label>
          <input
            id="inq-name"
            className={cn("field", errors.name && "field-error")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例如：王先生／某某建設"
          />
          {errors.name && <p className="mt-1.5 text-xs text-destructive">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="inq-email" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
            Email <span className="text-ochre">*</span>
          </label>
          <input
            id="inq-email"
            type="email"
            className={cn("field", errors.email && "field-error")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          {errors.email && <p className="mt-1.5 text-xs text-destructive">{errors.email}</p>}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="inq-phone" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
            電話（選填）
          </label>
          <input
            id="inq-phone"
            className="field"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="方便我們直接回電"
          />
        </div>
        <div>
          <label htmlFor="inq-intent" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
            洽詢類型
          </label>
          <select
            id="inq-intent"
            className="field"
            value={intent}
            onChange={(e) => setIntent(e.target.value as IntentKey)}
          >
            {INTENT_KEYS.map((k) => (
              <option key={k} value={k}>
                {INTENTS[k]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="inq-message" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
          想了解什麼 <span className="text-ochre">*</span>
        </label>
        <textarea
          id="inq-message"
          rows={compact ? 4 : 5}
          className={cn("field resize-y", errors.message && "field-error")}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="例如：想了解這件作品的價格與可預約看作品的時間；空間是 4 米寬的客廳主牆。"
        />
        {errors.message && <p className="mt-1.5 text-xs text-destructive">{errors.message}</p>}
      </div>

      {errors.form && <p className="text-sm text-destructive">{errors.form}</p>}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={create.isPending}
          className="bg-ink px-7 py-3 text-[13px] tracking-[0.16em] text-primary-foreground transition-colors hover:bg-ochre disabled:opacity-50"
        >
          {create.isPending ? "送出中…" : "送出洽詢"}
        </button>
        <p className="text-xs leading-relaxed text-muted-foreground">
          送出後由畫廊後台接收，不會自動寄確認信。
        </p>
      </div>
    </form>
  );
}
