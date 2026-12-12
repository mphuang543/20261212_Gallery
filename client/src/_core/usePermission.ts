import { useAuth } from "./useAuth";
import { can, type PermissionKey } from "@shared/permissions";

/** 前端用的權限判斷（只影響顯示；伺服器端另外會再檢查）。 */
export function usePermission() {
  const { user } = useAuth();
  return {
    user,
    isAdmin: user?.role === "admin",
    can: (perm: PermissionKey) => can(user ?? null, perm),
  };
}
