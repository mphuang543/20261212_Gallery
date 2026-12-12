import { readFileSync } from "node:fs";
import { db } from "../server/_core/db";
import { sql } from "drizzle-orm";

const raw = readFileSync(new URL("./seed.sql", import.meta.url), "utf8");

// 去掉整行註解（$md$ 區塊內不會有以 -- 開頭的行）
const body = raw
  .split("\n")
  .filter((line) => !line.trimStart().startsWith("--"))
  .join("\n");

/** 依分號切開，但跳過 $md$ … $md$ 之間的分號。 */
function splitStatements(text: string): string[] {
  const out: string[] = [];
  let buf = "";
  let inDollar = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (text.startsWith("$md$", i)) {
      inDollar = !inDollar;
      buf += "$md$";
      i += 3;
      continue;
    }
    if (ch === ";" && !inDollar) {
      if (buf.trim()) out.push(buf.trim());
      buf = "";
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

const statements = splitStatements(body);
for (const stmt of statements) {
  await db.execute(sql.raw(stmt));
}
console.log(`executed ${statements.length} statement(s)`);
process.exit(0);
