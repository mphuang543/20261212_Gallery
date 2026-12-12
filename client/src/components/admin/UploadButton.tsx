import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

type UploadResult = { url: string };

/** 把一個檔案傳到 /api/upload，回傳可直接使用的網址（/uploads/...）。 */
export async function uploadFile(file: File, kind: "image" | "audio"): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  body.append("kind", kind);
  const res = await fetch("/api/upload", {
    method: "POST",
    body,
    credentials: "include",
    headers: { "x-gallery-upload": "1" },
  });
  const data = (await res.json().catch(() => ({}))) as Partial<UploadResult> & { error?: string };
  if (!res.ok || !data.url) throw new Error(data.error ?? `上傳失敗（${res.status}）`);
  return data.url;
}

/**
 * 從電腦選檔上傳。可一次選多個（圖片），每個上傳完成就呼叫 onUploaded。
 */
export function UploadButton({
  kind,
  accept,
  multiple,
  label,
  onUploaded,
  className,
}: {
  kind: "image" | "audio";
  accept: string;
  multiple?: boolean;
  label: string;
  onUploaded: (urls: string[]) => void;
  className?: string;
}) {
  const input = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onPick(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const urls: string[] = [];
    const list = Array.from(files);
    try {
      for (let i = 0; i < list.length; i++) {
        setBusy(list.length > 1 ? `上傳中 ${i + 1}/${list.length}` : "上傳中…");
        urls.push(await uploadFile(list[i], kind));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "上傳失敗");
    } finally {
      setBusy(null);
      if (urls.length) onUploaded(urls);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className={cn("inline-flex flex-col gap-1", className)}>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => void onPick(e.target.files)}
      />
      <button
        type="button"
        disabled={!!busy}
        onClick={() => input.current?.click()}
        className="inline-flex items-center gap-2 border border-ink/25 px-4 py-2 text-[12px] tracking-[0.1em] text-ink transition-colors hover:border-ochre hover:text-ochre disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
        {busy ?? label}
      </button>
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
