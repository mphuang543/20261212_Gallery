import { Redirect } from "wouter";

/**
 * 舊的 scaffold 範例頁面。
 * 這個應用沒有「我的清單」這種個人頁面 —— 後台在 /admin，公開網站在 /。
 * 保留這個檔案只是為了不讓舊路由引用斷掉，實際導向後台。
 */
export default function Dashboard() {
  return <Redirect to="/admin" />;
}
