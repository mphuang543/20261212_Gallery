import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { ExternalLink, Images, Inbox, LayoutDashboard, LogOut, Plus, ShieldCheck, Users } from "lucide-react";
import { usePermission } from "@/_core/usePermission";
import type { PermissionKey } from "@shared/permissions";
import { useAuth } from "@/_core/useAuth";
import { trpc } from "@/_core/trpc";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: typeof Images; exact?: boolean; perm?: PermissionKey; adminOnly?: boolean };
const NAV: NavItem[] = [
  { href: "/admin", label: "總覽", icon: LayoutDashboard, exact: true },
  { href: "/admin/artworks", label: "作品管理", icon: Images },
  { href: "/admin/inquiries", label: "洽詢收件匣", icon: Inbox, perm: "inquiries" },
  { href: "/admin/buyers", label: "買家名單", icon: Users, perm: "buyers" },
  { href: "/admin/team", label: "團隊", icon: ShieldCheck, adminOnly: true },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const { logout } = useAuth();
  const perm = usePermission();
  const counts = trpc.inquiries.counts.useQuery(undefined, { enabled: perm.can("inquiries") });
  const nav = NAV.filter((n) => (n.adminOnly ? perm.isAdmin : n.perm ? perm.can(n.perm) : true));
  const newCount = counts.data?.rows.find((r) => r.status === "new")?.count ?? 0;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  async function onLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div className="min-h-screen bg-[#f1ece3]">
      <header className="sticky top-0 z-40 border-b border-hairline bg-background">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-6 px-5 sm:px-8">
          <div className="flex items-center gap-8">
            <Link to="/admin" className="flex items-baseline gap-2">
              <span className="font-serif text-lg tracking-[0.16em] text-ink">礫石</span>
              <span className="text-[10px] tracking-[0.28em] text-ochre">後台</span>
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {nav.map((item) => {
                const active = item.exact ? location === item.href : location.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 text-[13px] tracking-[0.08em] transition-colors",
                      active ? "bg-secondary text-ink" : "text-ink/60 hover:bg-secondary/60 hover:text-ink",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                    {item.href === "/admin/inquiries" && newCount > 0 && (
                      <span className="ml-1 bg-ochre px-1.5 py-0.5 text-[10px] text-primary-foreground">
                        {newCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {perm.can("artworks.edit") && (
            <Link
              to="/admin/artworks/new"
              className="hidden items-center gap-2 bg-ink px-4 py-2 text-[12px] tracking-[0.12em] text-primary-foreground transition-colors hover:bg-ochre sm:flex"
            >
              <Plus className="h-3.5 w-3.5" />
              新增作品
            </Link>
            )}
            <Link
              to="/"
              className="hidden items-center gap-1.5 text-[12px] tracking-[0.1em] text-ink/50 transition-colors hover:text-ochre sm:flex"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              看網站
            </Link>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="flex items-center gap-1.5 text-[12px] tracking-[0.1em] text-ink/50 transition-colors hover:text-ochre"
            >
              <LogOut className="h-3.5 w-3.5" />
              登出
            </button>
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto border-t border-hairline px-5 py-2 md:hidden">
          {nav.map((item) => {
            const active = item.exact ? location === item.href : location.startsWith(item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "whitespace-nowrap px-3 py-1.5 text-[12px] tracking-[0.08em]",
                  active ? "bg-secondary text-ink" : "text-ink/60",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>
      <main className="mx-auto max-w-[1500px] px-5 py-10 sm:px-8">{children}</main>
    </div>
  );
}

/** 後台頁面標頭：標題 + 說明 + 右側動作。 */
export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 border-b border-hairline pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-2 font-serif text-2xl text-ink sm:text-3xl">{title}</h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
