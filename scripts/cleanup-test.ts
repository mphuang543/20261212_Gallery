import { db } from "../server/_core/db";
import { sql } from "drizzle-orm";
await db.execute(sql`delete from artworks where title like '測試作品%'`);
await db.execute(sql`delete from inquiries where email in ('api@example.com','test@example.com')`);
const a = await db.execute(sql`select count(*)::int as n from artworks`);
const b = await db.execute(sql`select count(*)::int as n from inquiries`);
console.log("artworks", (a as any).rows?.[0]?.n, "inquiries", (b as any).rows?.[0]?.n);
process.exit(0);
