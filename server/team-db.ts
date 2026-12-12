// 帳號與行政助理管理（只有最高管理者能呼叫）。
import { hash as bcryptHash } from "bcryptjs";
import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "./_core/db";
import { users } from "../drizzle/schema";

const publicCols = {
  id: users.id,
  email: users.email,
  name: users.name,
  role: users.role,
  permissions: users.permissions,
  createdAt: users.createdAt,
};

export async function listAccounts() {
  return db.select(publicCols).from(users).orderBy(asc(users.createdAt)).limit(500);
}

export async function getAccount(id: string) {
  const [row] = await db.select(publicCols).from(users).where(eq(users.id, id));
  return row ?? null;
}

/** 設定角色與權限。條件寫在 SQL：永遠不會改到管理者帳號。 */
export async function setRoleAndPermissions(id: string, role: "assistant" | "user", permissions: string[]) {
  const [row] = await db
    .update(users)
    .set({ role, permissions: role === "assistant" ? permissions : [] })
    .where(and(eq(users.id, id), ne(users.role, "admin")))
    .returning(publicCols);
  return row ?? null;
}

/** 重設助理密碼（只能重設行政助理，不能動管理者或一般會員）。 */
export async function resetAssistantPassword(id: string, password: string) {
  const passwordHash = await bcryptHash(password, 10);
  const [row] = await db
    .update(users)
    .set({ passwordHash })
    .where(and(eq(users.id, id), eq(users.role, "assistant")))
    .returning({ id: users.id });
  return Boolean(row);
}
