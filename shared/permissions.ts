// 後台權限：管理者（admin）擁有全部權限；行政助理（assistant）只有管理者勾選給他的權限，
// 而且永遠不能管理帳號，所以權限不可能大於管理者。
import type { SessionUser } from "./types";

export const PERMISSION_KEYS = [
  "artworks.edit",
  "artworks.publish",
  "artworks.delete",
  "inquiries",
  "buyers",
  "buyers.delete",
] as const;
export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export const PERMISSIONS: Record<PermissionKey, { label: string; hint: string }> = {
  "artworks.edit": { label: "新增與修改作品", hint: "含上傳圖片、配樂、AI 文案、改庫存狀態；只能存草稿" },
  "artworks.publish": { label: "發布／下架作品", hint: "決定作品是否出現在公開網站" },
  "artworks.delete": { label: "刪除作品", hint: "刪除後無法復原" },
  inquiries: { label: "查看與處理洽詢", hint: "可看到訪客的聯絡資料" },
  buyers: { label: "買家名單", hint: "查看、新增、修改潛力買家" },
  "buyers.delete": { label: "刪除買家", hint: "刪除後無法復原" },
};

/** 新增助理時預設勾選的權限：能輸入資料，但不能發布或刪除。 */
export const DEFAULT_ASSISTANT_PERMISSIONS: PermissionKey[] = ["artworks.edit", "inquiries", "buyers"];

export function isPermission(v: string): v is PermissionKey {
  return (PERMISSION_KEYS as readonly string[]).includes(v);
}

/** 是否為後台工作人員（管理者或助理）。 */
export function isStaff(user: Pick<SessionUser, "role"> | null | undefined): boolean {
  return user?.role === "admin" || user?.role === "assistant";
}

export function can(user: Pick<SessionUser, "role" | "permissions"> | null | undefined, perm: PermissionKey): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return user.role === "assistant" && user.permissions.includes(perm);
}

export const ROLE_LABEL: Record<string, string> = {
  admin: "最高管理者",
  assistant: "行政助理",
  user: "一般會員",
};
