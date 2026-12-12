// 後台的權限檢查（伺服器端，不只是前端隱藏）。
import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "./_core/trpc";
import { can, isStaff, type PermissionKey } from "../shared/permissions";
import type { SessionUser } from "../shared/types";

/** 管理者或行政助理都可以（用於只讀的後台總覽、作品列表等）。 */
export const staffProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!isStaff(ctx.user)) throw new TRPCError({ code: "FORBIDDEN", message: "這個帳號沒有後台權限。" });
  return next({ ctx });
});

/** 需要某一項權限：管理者一律通過；助理要被勾選這項權限。 */
export function permProcedure(perm: PermissionKey) {
  return staffProcedure.use(({ ctx, next }) => {
    if (!can(ctx.user, perm)) throw new TRPCError({ code: "FORBIDDEN", message: "你沒有這項操作的權限，請洽管理者。" });
    return next({ ctx });
  });
}

/** 在 procedure 內部再細查一次（例如「存草稿可以、發布不行」）。 */
export function assertCan(user: SessionUser, perm: PermissionKey, message: string) {
  if (!can(user, perm)) throw new TRPCError({ code: "FORBIDDEN", message });
}
