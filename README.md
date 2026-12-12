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

> 如果出現「Port 3000 is already in use」，代表電腦上有別的程式用了 3000，請在 `.env` 把 `PORT` 和 `API_PORT` 改成 `5173`、`5174`，網址改用 http://localhost:5173 。

**第一個註冊的帳號會成為管理者**：到 http://localhost:3000/signup 註冊，之後就能進入後台 http://localhost:3000/admin。

之後每次使用只要：`docker compose up -d` 再 `pnpm dev`（`pnpm dev` 會先自動更新資料庫結構）。

## 後台功能

- **管理者與行政助理**（後台「團隊」，只有最高管理者看得到）：第一個註冊的帳號是最高管理者。管理者可以直接建立行政助理帳號，或把已註冊的會員設為助理，並勾選助理能做的事（新增修改作品、發布／下架、刪除作品、洽詢、買家名單、刪除買家）。助理永遠不能管理帳號，權限不會大於管理者；沒有發布權限的助理只能存草稿，由管理者發布。

- **上傳圖片與配樂**：在作品編輯頁直接從電腦選檔（圖片 20 MB、音樂 30 MB 以內），檔案存放在 `uploads/` 資料夾。備份網站時記得一起備份這個資料夾和資料庫。
- **AI 撰寫文案**：在「04 作品解說」按「產生文案」，AI 會依作品資料與主視覺圖片寫出短介、描述長文、策展筆記與配樂建議，預覽後再套用。需要在 `.env` 設定 `ANTHROPIC_API_KEY`（到 https://console.anthropic.com 申請，依用量計費，一篇文案約新台幣 1–3 元）。
- **潛力買家名單**（後台「買家名單」）：記錄政府單位、建設公司、收藏家、通路等潛在客戶，追蹤開發進度與下次跟進日期，到期會標紅。洽詢收件匣可一鍵「加入買家名單」。頁面上方有各作品線的開發指引（去哪裡找買家）。
- **現貨數量**：木雕等量產品可填寫現貨數量，作品頁會顯示「現貨 N 件」。

## 檢查

```powershell
pnpm typecheck   # 型別檢查
pnpm lint        # 程式碼檢查
pnpm test        # 自動測試
pnpm build       # 正式版建置
```

## 來源

本專案由 teamily.ai 產生的版本（2026-12-11）移植而來，之後獨立維護。
