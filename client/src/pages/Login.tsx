import { isStaff } from "@shared/permissions";
import { useState, type FormEvent } from "react";
import { Link, Redirect } from "wouter";
import { useAuth } from "@/_core/useAuth";
import { trpc } from "@/_core/trpc";

export default function Login() {
  const { login, user } = useAuth();
  const claimable = trpc.auth.adminClaimable.useQuery();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "登入失敗，請確認帳號密碼。");
    } finally {
      setBusy(false);
    }
  }

  if (user) return <Redirect to={isStaff(user) ? "/admin" : "/"} />;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-16">
      <div className="w-full max-w-sm">
        <Link to="/" className="font-serif text-xl tracking-[0.18em] text-ink">
          礫石
        </Link>
        <p className="eyebrow mt-8">畫廊後台</p>
        <h1 className="mt-4 font-serif text-2xl text-ink">登入</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          後台只開放給畫廊同仁。訪客不需要登入就能瀏覽作品與送出洽詢。
        </p>

        <form onSubmit={(e) => void onSubmit(e)} className="mt-8 space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
              密碼
            </label>
            <input
              id="password"
              type="password"
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-ink px-6 py-3 text-[13px] tracking-[0.16em] text-primary-foreground transition-colors hover:bg-ochre disabled:opacity-50"
          >
            {busy ? "登入中…" : "登入"}
          </button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground">
          還沒有帳號？{" "}
          <Link to="/signup" className="text-ochre underline-offset-4 hover:underline">
            建立帳號
          </Link>
        </p>
        {claimable.data && !claimable.data.claimed && (
          <p className="mt-4 border border-ochre/40 bg-card px-4 py-3 text-xs leading-relaxed text-ink/70">
            目前還沒有管理者。第一位註冊的帳號會自動成為畫廊管理者，可新增作品與查看洽詢。
          </p>
        )}
        <p className="mt-8 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-ochre">
            ← 回到網站
          </Link>
        </p>
      </div>
    </main>
  );
}
