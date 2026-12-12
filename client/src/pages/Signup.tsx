import { isStaff } from "@shared/permissions";
import { useState, type FormEvent } from "react";
import { Link, Redirect } from "wouter";
import { useAuth } from "@/_core/useAuth";
import { trpc } from "@/_core/trpc";

export default function Signup() {
  const { signup, user } = useAuth();
  const claimable = trpc.auth.adminClaimable.useQuery();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const willBeAdmin = claimable.data ? !claimable.data.claimed : false;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signup(email, password, name || undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : "建立帳號失敗，請稍後再試。");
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
        <h1 className="mt-4 font-serif text-2xl text-ink">建立帳號</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          給畫廊同仁使用。註冊後請管理者在後台「團隊」頁把你設為行政助理，就能協助輸入作品與資料。
        </p>

        {willBeAdmin && (
          <p className="mt-5 border border-ochre/40 bg-card px-4 py-3 text-xs leading-relaxed text-ink/70">
            目前還沒有管理者，這個帳號會成為畫廊管理者（admin）。
          </p>
        )}

        <form onSubmit={(e) => void onSubmit(e)} className="mt-8 space-y-5">
          <div>
            <label htmlFor="name" className="mb-2 block text-xs tracking-[0.12em] text-ink/70">
              姓名（選填）
            </label>
            <input
              id="name"
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          </div>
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
              密碼（至少 8 個字元）
            </label>
            <input
              id="password"
              type="password"
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
              autoComplete="new-password"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-ink px-6 py-3 text-[13px] tracking-[0.16em] text-primary-foreground transition-colors hover:bg-ochre disabled:opacity-50"
          >
            {busy ? "建立中…" : "建立帳號"}
          </button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground">
          已經有帳號？{" "}
          <Link to="/login" className="text-ochre underline-offset-4 hover:underline">
            登入
          </Link>
        </p>
        <p className="mt-8 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-ochre">
            ← 回到網站
          </Link>
        </p>
      </div>
    </main>
  );
}
