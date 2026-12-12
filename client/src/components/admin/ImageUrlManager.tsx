import { useState } from "react";
import { ArrowDown, ArrowUp, ImageOff, Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { UploadButton } from "@/components/admin/UploadButton";

/**
 * 圖片網址管理：一次貼多個網址、即時縮圖、指定主視覺、調整順序。
 * 主視覺就是清單的第一張 —— 這樣「指定主視覺」與「調整順序」是同一件事，
 * 不會出現兩套順序互相矛盾。
 */
export function ImageUrlManager({
  urls,
  onChange,
}: {
  urls: string[];
  onChange: (next: string[]) => void;
}) {
  const [bulk, setBulk] = useState("");
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  function addBulk() {
    const incoming = bulk
      .split(/[\n,\s]+/)
      .map((s) => s.trim())
      .filter((s) => /^https?:\/\//i.test(s));
    if (!incoming.length) return;
    const merged = [...urls];
    for (const u of incoming) if (!merged.includes(u)) merged.push(u);
    onChange(merged.slice(0, 24));
    setBulk("");
  }

  function addUploaded(incoming: string[]) {
    const merged = [...urls];
    for (const u of incoming) if (!merged.includes(u)) merged.push(u);
    onChange(merged.slice(0, 24));
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...urls];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 border border-hairline bg-card/60 px-4 py-4">
        <UploadButton
          kind="image"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          label="從電腦上傳圖片"
          onUploaded={addUploaded}
        />
        <p className="text-[11px] text-muted-foreground">JPG / PNG / WebP，每張 20 MB 以內，可一次選多張。</p>
      </div>
      <div>
        <label htmlFor="bulk-urls" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
          或貼上圖片網址（可一次多個，用換行或逗號分隔）
        </label>
        <textarea
          id="bulk-urls"
          rows={3}
          className="field resize-y font-mono text-xs"
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          placeholder={"https://example.com/work-01.jpg\nhttps://example.com/work-02.jpg"}
        />
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            onClick={addBulk}
            className="border border-ochre/50 px-4 py-2 text-[12px] tracking-[0.1em] text-ochre transition-colors hover:bg-ochre hover:text-primary-foreground"
          >
            加入圖片
          </button>
          <p className="text-[11px] text-muted-foreground">
            只接受 http(s) 網址；最多 24 張。第一張就是主視覺。
          </p>
        </div>
      </div>

      {urls.length === 0 ? (
        <div className="flex items-center gap-3 border border-dashed border-hairline px-5 py-8">
          <ImageOff className="h-5 w-5 text-ink/25" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            還沒有圖片。貼上網址後會在這裡看到縮圖，並可指定主視覺與調整順序。
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {urls.map((url, i) => (
            <li
              key={url}
              className={cn(
                "border bg-background",
                i === 0 ? "border-ochre" : "border-hairline",
              )}
            >
              <div className="relative aspect-[4/3] bg-secondary">
                {broken[url] ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-3 text-center">
                    <ImageOff className="h-4 w-4 text-ink/30" />
                    <p className="text-[10px] leading-tight text-ink/40">圖片載入失敗</p>
                  </div>
                ) : (
                  <img
                    src={url}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={() => setBroken((b) => ({ ...b, [url]: true }))}
                  />
                )}
                {i === 0 && (
                  <span className="absolute left-0 top-0 flex items-center gap-1 bg-ochre px-2 py-1 text-[10px] tracking-[0.1em] text-primary-foreground">
                    <Star className="h-3 w-3" />
                    主視覺
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 border-t border-hairline px-2 py-1.5">
                <span className="truncate text-[10px] text-muted-foreground" title={url}>
                  {url.replace(/^https?:\/\//, "").slice(0, 34)}
                </span>
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    className="p-1 text-ink/45 hover:text-ochre disabled:opacity-25"
                    title="往前移"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === urls.length - 1}
                    className="p-1 text-ink/45 hover:text-ochre disabled:opacity-25"
                    title="往後移"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(urls.filter((u) => u !== url))}
                    className="p-1 text-ink/40 hover:text-destructive"
                    title="移除"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
