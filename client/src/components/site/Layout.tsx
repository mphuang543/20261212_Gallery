import { isStaff } from "@shared/permissions";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X } from "lucide-react";
import { CATEGORIES } from "@shared/gallery";
import { useAuth } from "@/_core/useAuth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/works", label: "作品" },
  { href: "/about", label: "關於畫廊" },
  { href: "/contact", label: "聯絡我們" },
];

function Wordmark() {
  return (
    <Link to="/" className="group flex items-baseline gap-3">
      <span className="font-serif text-xl tracking-[0.18em] text-ink transition-colors group-hover:text-ochre">
        礫石
      </span>
      <span className="hidden text-[10px] tracking-[0.34em] text-muted-foreground sm:inline">
        LISHI GALLERY
      </span>
    </Link>
  );
}

const CURRENT_YEAR = new Date().getFullYear();

export function SiteLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user } = useAuth();
  // 選單開啟狀態綁定當下路徑：換頁後自動視為關閉，不必在 effect 裡 setState。
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === location;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-hairline bg-background/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 sm:px-8">
          <Wordmark />
          <nav className="hidden items-center gap-9 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "text-[13px] tracking-[0.14em] transition-colors hover:text-ochre",
                  location.startsWith(item.href) ? "text-ochre" : "text-ink/70",
                )}
              >
                {item.label}
              </Link>
            ))}
            {isStaff(user) ? (
              <Link
                to="/admin"
                className="border border-ochre/50 px-4 py-2 text-[12px] tracking-[0.14em] text-ochre transition-colors hover:bg-ochre hover:text-primary-foreground"
              >
                後台
              </Link>
            ) : (
              <Link
                to="/login"
                className="text-[12px] tracking-[0.14em] text-ink/40 transition-colors hover:text-ochre"
              >
                登入
              </Link>
            )}
          </nav>
          <button
            type="button"
            className="md:hidden"
            aria-label="開啟選單"
            onClick={() => setOpenAt(open ? null : location)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <div className="border-t border-hairline bg-background px-5 py-4 md:hidden">
            <div className="flex flex-col gap-4">
              {NAV.map((item) => (
                <Link key={item.href} to={item.href} className="text-sm tracking-[0.12em] text-ink/80">
                  {item.label}
                </Link>
              ))}
              <Link
                to={isStaff(user) ? "/admin" : "/login"}
                className="text-sm tracking-[0.12em] text-ochre"
              >
                {isStaff(user) ? "後台" : "登入"}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-24 border-t border-hairline bg-[#f1ece3]">
        <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
          <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <p className="font-serif text-lg tracking-[0.18em] text-ink">礫石畫廊</p>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
                一位藝術家，四條作品線。從廣場上的石頭到書桌上的一件小畫，我們負責讓它們被看見、被理解、被收藏。
              </p>
            </div>
            <div>
              <p className="eyebrow">作品分區</p>
              <ul className="mt-4 space-y-2">
                {CATEGORIES.map((c) => (
                  <li key={c.key}>
                    <Link
                      to={`/works?category=${c.key}`}
                      className="text-sm text-ink/70 transition-colors hover:text-ochre"
                    >
                      {c.no}　{c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="eyebrow">聯絡</p>
              <ul className="mt-4 space-y-2 text-sm text-ink/70">
                <li>收藏洽詢與預約看作品</li>
                <li>
                  <Link to="/contact" className="text-ochre underline-offset-4 hover:underline">
                    填寫洽詢表單
                  </Link>
                </li>
                <li className="pt-2 text-xs text-muted-foreground">
                  公共藝術標案、建案合作請於表單選擇「公共藝術專案」。
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-14 flex flex-col gap-2 border-t border-hairline pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>© {CURRENT_YEAR} 礫石畫廊 Lishi Gallery</p>
            <p>本站作品資料含範例內容，標示「範例」者待替換為真實作品。</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
