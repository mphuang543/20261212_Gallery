import { db } from "../server/_core/db";
import { sql } from "drizzle-orm";

async function main() {
  const r = await db.execute(
    sql`select category, count(*)::int as n, bool_and(is_sample) as all_sample from artworks group by category order by category`,
  );
  console.log(JSON.stringify((r as unknown as { rows: unknown[] }).rows ?? r, null, 1));
  process.exit(0);
}
void main();
