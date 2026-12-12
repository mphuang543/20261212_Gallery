// 本機檔案上傳：作品圖片與配樂直接存到伺服器磁碟（預設 ./uploads），
// 由 /uploads/<年>/<月>/<隨機檔名> 對外提供。
//
// 取代 teamily 平台的 /app-storage（需要平台簽發的金鑰），讓專案可以獨立運作。
// 部署到雲端時，UPLOAD_DIR 要指向會保留的磁碟（persistent volume）。
import { randomBytes } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Context } from "hono";
import { authProvider } from "./_core/auth";
import { can } from "../shared/permissions";

export const UPLOAD_HEADER = "x-gallery-upload";

const IMAGE_MAX = 20 * 1024 * 1024; // 20 MB
const AUDIO_MAX = 30 * 1024 * 1024; // 30 MB

/** 允許的檔案類型 → 副檔名。只收這些，避免有人上傳 HTML/SVG 夾帶腳本。 */
const ALLOWED: Record<string, { ext: string; kind: "image" | "audio" }> = {
  "image/jpeg": { ext: "jpg", kind: "image" },
  "image/png": { ext: "png", kind: "image" },
  "image/webp": { ext: "webp", kind: "image" },
  "image/gif": { ext: "gif", kind: "image" },
  "audio/mpeg": { ext: "mp3", kind: "audio" },
  "audio/mp3": { ext: "mp3", kind: "audio" },
  "audio/wav": { ext: "wav", kind: "audio" },
  "audio/x-wav": { ext: "wav", kind: "audio" },
  "audio/ogg": { ext: "ogg", kind: "audio" },
  "audio/mp4": { ext: "m4a", kind: "audio" },
  "audio/x-m4a": { ext: "m4a", kind: "audio" },
};

const SERVE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
};

export function uploadDir(): string {
  return path.resolve(process.env.UPLOAD_DIR || "uploads");
}

/** POST /api/upload（multipart，欄位名 file）。只有 admin 能上傳。 */
export async function handleUpload(c: Context): Promise<Response> {
  // 自訂標頭：跨站表單無法帶上它（會觸發 CORS 預檢而被擋），等於 CSRF 防護。
  if (c.req.header(UPLOAD_HEADER) !== "1") {
    return c.json({ error: "missing upload header" }, 400);
  }
  const user = await authProvider().getSession(c);
  if (!can(user, "artworks.edit")) {
    return c.json({ error: "你沒有上傳檔案的權限" }, 403);
  }

  let file: unknown;
  let expected: unknown;
  try {
    const form = await c.req.formData();
    file = form.get("file");
    expected = form.get("kind");
  } catch {
    return c.json({ error: "上傳格式錯誤" }, 400);
  }
  if (!(file instanceof File)) return c.json({ error: "沒有收到檔案" }, 400);

  const type = ALLOWED[file.type.toLowerCase()];
  if (!type) {
    return c.json({ error: `不支援的檔案類型（${file.type || "未知"}）。圖片請用 JPG/PNG/WebP，音樂請用 MP3/WAV/M4A。` }, 415);
  }
  if ((expected === "image" || expected === "audio") && expected !== type.kind) {
    return c.json({ error: expected === "image" ? "這裡只能上傳圖片檔" : "這裡只能上傳音樂檔" }, 415);
  }
  const max = type.kind === "image" ? IMAGE_MAX : AUDIO_MAX;
  if (file.size > max) {
    return c.json({ error: `檔案太大（上限 ${max / 1024 / 1024} MB）` }, 413);
  }

  const now = new Date();
  const sub = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  const name = `${randomBytes(12).toString("hex")}.${type.ext}`;
  const dir = path.join(uploadDir(), sub);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));

  return c.json({ url: `/uploads/${sub}/${name}`, kind: type.kind, size: file.size });
}

const SAFE_PATH = /^\d{4}\/\d{2}\/[a-f0-9]{24}\.(jpg|png|webp|gif|mp3|wav|ogg|m4a)$/;

/** GET /uploads/*：只回傳本程式產生的檔名格式，杜絕路徑穿越。 */
export async function serveUpload(c: Context): Promise<Response> {
  const rel = c.req.path.replace(/^\/uploads\//, "");
  if (!SAFE_PATH.test(rel)) return c.text("Not found", 404);
  const full = path.join(uploadDir(), rel);
  try {
    await stat(full);
    const body = await readFile(full);
    const ext = rel.split(".").pop() ?? "";
    return c.body(body, 200, {
      "Content-Type": SERVE_TYPES[ext] ?? "application/octet-stream",
      // 檔名是隨機產生、內容不會變，可以長期快取。
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
  } catch {
    return c.text("Not found", 404);
  }
}
