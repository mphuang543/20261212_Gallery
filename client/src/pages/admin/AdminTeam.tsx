import { useState } from "react";
import { KeyRound, ShieldCheck, UserPlus } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { usePermission } from "@/_core/usePermission";
import { AdminLayout, AdminPageHeader } from "@/components/admin/AdminLayout";
import { cn } from "@/lib/utils";
import {
  DEFAULT_ASSISTANT_PERMISSIONS,
  PERMISSION_KEYS,
  PERMISSIONS,
  ROLE_LABEL,
  isPermission,
  type PermissionKey,
} from "@shared/permissions";

type Account = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  permissions: string[];
  createdAt: Date | string;
};

function PermissionPicker({ value, onChange }: { value: PermissionKey[]; onChange: (v: PermissionKey[]) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {PERMISSION_KEYS.map((k) => {
        const on = value.includes(k);
        return (
          <label
            key={k}
            className={cn(
              "flex cursor-pointer items-start gap-3 border px-3 py-2.5 transition-colors",
              on ? "border-ochre/60 bg-ochre/5" : "border-input hover:border-ochre/40",
            )}
          >
            <input
              type="checkbox"
              className="mt-1 accent-[#8A5A3B]"
              checked={on}
              onChange={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])}
            />
            <span>
              <span className="block text-sm text-ink">{PERMISSIONS[k].label}</span>
              <span className="block text-[11px] text-muted-foreground">{PERMISSIONS[k].hint}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

function AccountRow({ a, onSaved }: { a: Account; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<"assistant" | "user">(a.role === "assistant" ? "assistant" : "user");
  const [perms, setPerms] = useState<PermissionKey[]>(
    a.role === "assistant" ? a.permissions.filter(isPermission) : DEFAULT_ASSISTANT_PERMISSIONS,
  );
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const update = trpc.team.update.useMutation();
  const reset = trpc.team.resetPassword.useMutation();
  const isAdmin = a.role === "admin";

  async function save() {
    setMsg(null);
    try {
      await update.mutateAsync({ id: a.id, role, permissions: role === "assistant" ? perms : [] });
      setMsg("已儲存。對方下一個動作就會套用新權限。");
      onSaved();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "儲存失敗");
    }
  }

  async function resetPw() {
    setMsg(null);
    try {
      await reset.mutateAsync({ id: a.id, password: pw });
      setPw("");
      setMsg("密碼已重設，請把新密碼告訴對方。");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "重設失敗");
    }
  }

  return (
    <li className="bg-background">
      <button
        type="button"
        disabled={isAdmin}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left enabled:hover:bg-card/60"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-ink">{a.name || a.email}</span>
            <span
              className={cn(
                "border px-1.5 py-0.5 text-[10px] tracking-[0.1em]",
                isAdmin ? "border-ochre bg-ochre text-primary-foreground" : a.role === "assistant" ? "border-ochre/50 text-ochre" : "border-ink/20 text-ink/50",
              )}
            >
              {ROLE_LABEL[a.role] ?? a.role}
            </span>
          </div>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {a.email}
            {a.role === "assistant" &&
              `　·　${a.permissions.filter(isPermission).map((p) => PERMISSIONS[p].label).join("、") || "尚未給任何權限"}`}
            {isAdmin && "　·　全部權限，並可管理團隊（不能被修改）"}
          </p>
        </div>
        {!isAdmin && <span className="shrink-0 text-[11px] text-ochre">{open ? "收合" : "設定"}</span>}
      </button>

      {open && !isAdmin && (
        <div className="space-y-5 border-t border-hairline bg-card/40 px-5 py-5">
          <div className="flex flex-wrap gap-2">
            {(["assistant", "user"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={cn(
                  "border px-4 py-2 text-[12px] tracking-[0.08em]",
                  role === r ? "border-ochre bg-ochre text-primary-foreground" : "border-input text-ink/65 hover:border-ochre hover:text-ochre",
                )}
              >
                {r === "assistant" ? "設為行政助理" : "一般會員（沒有後台權限）"}
              </button>
            ))}
          </div>
          {role === "assistant" && <PermissionPicker value={perms} onChange={setPerms} />}
          <button
            type="button"
            disabled={update.isPending}
            onClick={() => void save()}
            className="bg-ink px-5 py-2.5 text-[12px] tracking-[0.1em] text-primary-foreground hover:bg-ochre disabled:opacity-50"
          >
            {update.isPending ? "儲存中…" : "儲存權限"}
          </button>

          {a.role === "assistant" && (
            <div className="border-t border-hairline pt-4">
              <p className="mb-2 flex items-center gap-2 text-xs tracking-[0.12em] text-ink/70">
                <KeyRound className="h-3.5 w-3.5" />
                重設助理密碼（助理忘記密碼時使用）
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  className="field max-w-xs"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  placeholder="新密碼，至少 8 個字元"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  disabled={reset.isPending || pw.length < 8}
                  onClick={() => void resetPw()}
                  className="border border-ink/25 px-4 py-2 text-[12px] tracking-[0.1em] text-ink hover:border-ochre hover:text-ochre disabled:opacity-40"
                >
                  重設密碼
                </button>
              </div>
            </div>
          )}
          {msg && <p className="text-[12px] text-ink/75">{msg}</p>}
        </div>
      )}
    </li>
  );
}

export default function AdminTeam() {
  const { isAdmin } = usePermission();
  const utils = trpc.useUtils();
  const list = trpc.team.list.useQuery(undefined, { enabled: isAdmin });
  const create = trpc.team.createAssistant.useMutation();
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [perms, setPerms] = useState<PermissionKey[]>(DEFAULT_ASSISTANT_PERMISSIONS);
  const [error, setError] = useState<string | null>(null);

  if (!isAdmin) {
    return (
      <AdminLayout>
        <AdminPageHeader eyebrow="團隊" title="權限不足" description="只有最高管理者可以管理團隊與助理權限。" />
      </AdminLayout>
    );
  }

  async function submit() {
    setError(null);
    try {
      await create.mutateAsync({ email: email.trim(), name: name.trim() || undefined, password, permissions: perms });
      setCreating(false);
      setEmail("");
      setName("");
      setPassword("");
      setPerms(DEFAULT_ASSISTANT_PERMISSIONS);
      void utils.team.list.invalidate();
    } catch (e) {
      setError(e instanceof Error ? e.message : "建立失敗");
    }
  }

  const rows = (list.data ?? []) as Account[];
  const order: Record<string, number> = { admin: 0, assistant: 1, user: 2 };
  rows.sort((x, y) => (order[x.role] ?? 3) - (order[y.role] ?? 3));

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="團隊"
        title="管理者與行政助理"
        description="新增行政助理並勾選他能做的事。助理永遠不能管理帳號，所以權限不會大於最高管理者。"
        actions={
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 bg-ink px-5 py-2.5 text-[12px] tracking-[0.12em] text-primary-foreground hover:bg-ochre"
          >
            <UserPlus className="h-3.5 w-3.5" />
            新增行政助理
          </button>
        }
      />

      {creating && (
        <div className="mt-6 space-y-5 border border-ochre/40 bg-card/70 px-5 py-5">
          <p className="text-sm text-ink">新增行政助理</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="t-email" className="mb-1.5 block text-xs tracking-[0.12em] text-ink/70">
                Email（登入帳號）
              </label>
              <input id="t-email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label htmlFor="t-name" className="mb-1.5 block text-xs tracking-[0.12em] text-ink/70">
                姓名
              </label>
              <input id="t-name" className="field" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label htmlFor="t-pw" className="mb-1.5 block text-xs tracking-[0.12em] text-ink/70">
                初始密碼（至少 8 個字元）
              </label>
              <input
                id="t-pw"
                type="text"
                className="field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs tracking-[0.12em] text-ink/70">可以做的事</p>
            <PermissionPicker value={perms} onChange={setPerms} />
          </div>
          {error && <p className="text-[12px] text-destructive">{error}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={create.isPending}
              onClick={() => void submit()}
              className="bg-ink px-5 py-2.5 text-[12px] tracking-[0.1em] text-primary-foreground hover:bg-ochre disabled:opacity-50"
            >
              {create.isPending ? "建立中…" : "建立助理帳號"}
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="border border-ink/25 px-5 py-2.5 text-[12px] tracking-[0.1em] text-ink hover:border-ochre hover:text-ochre"
            >
              取消
            </button>
          </div>
        </div>
      )}

      <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5" />
        也可以讓助理先到網站自行註冊，再從下方名單把他設為行政助理。
      </p>
      <ul className="mt-3 space-y-px bg-hairline">
        {rows.map((a) => (
          <AccountRow key={`${a.id}-${a.role}-${a.permissions.join(",")}`} a={a} onSaved={() => void utils.team.list.invalidate()} />
        ))}
      </ul>
    </AdminLayout>
  );
}
