# 礫石畫廊 Lishi Gallery

畫廊作品資料庫、對外展示網站與管理後台。四條作品線：公共藝術、水彩・油畫、藝術收藏品、木雕。
規格見 [docs/webapp-spec.md](docs/webapp-spec.md)。

技術：React 19 + Vite + Tailwind（前端）、Hono + tRPC（後端）、PostgreSQL + Drizzle ORM（資料庫）。

## 在本機（Windows）執行

需要先安裝：
- [Node.js 22 以上](https://nodejs.org/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)（用來跑 PostgreSQL）
- pnpm：安裝 Node 後在終端機執行 `corepack enable`

第一次執行（在專案資料夾 `D:\AI_Agent\20261212_Gallery` 開 PowerShell）：

```powershell
copy .env.example .env        # 建立設定檔
docker compose up -d          # 啟動資料庫
pnpm install                  # 安裝套件
pnpm db:migrate               # 建立資料表並匯入 10 件範例作品
pnpm dev                      # 啟動網站
```

打開 http://localhost:3000 就能看到網站。

**第一個註冊的帳號會成為管理者**：到 http://localhost:3000/signup 註冊，之後就能進入後台 http://localhost:3000/admin。

之後每次使用只要：`docker compose up -d` 再 `pnpm dev`。

## 檢查

```powershell
pnpm typecheck   # 型別檢查
pnpm lint        # 程式碼檢查
pnpm test        # 自動測試
pnpm build       # 正式版建置
```

## 來源

本專案由 teamily.ai 產生的版本（2026-12-11）移植而來，之後獨立維護。
