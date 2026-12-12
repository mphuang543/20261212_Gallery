import { db } from "../server/_core/db";
import { sql } from "drizzle-orm";
const r = await db.execute(sql`select name, email, intent, status, left(message,30) as msg from inquiries order by created_at desc limit 5`);
console.log(JSON.stringify((r as any).rows ?? r, null, 1));
process.exit(0);
