import { Route, Switch, Redirect } from "wouter";
import { useAuth } from "./_core/useAuth";
import { isStaff } from "@shared/permissions";
import AdminTeam from "./pages/admin/AdminTeam";
import Home from "./pages/Home";
import Works from "./pages/Works";
import ArtworkDetail from "./pages/ArtworkDetail";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminArtworks from "./pages/admin/AdminArtworks";
import AdminArtworkEditor from "./pages/admin/AdminArtworkEditor";
import AdminBuyers from "./pages/admin/AdminBuyers";
import AdminInquiries from "./pages/admin/AdminInquiries";

/** 後台守門：登入且為管理者或行政助理。伺服器端另外再檢查一次，前端只是體驗。 */
function AdminOnly({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">載入中…</p>
      </div>
    );
  }
  if (!user) return <Redirect to="/login" />;
  if (!isStaff(user)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-5">
        <div className="max-w-md border border-hairline bg-card px-8 py-12">
          <p className="eyebrow">權限不足</p>
          <h1 className="mt-3 font-serif text-xl text-ink">這個帳號沒有後台權限</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            後台只開放給管理者與行政助理。若你需要協助管理作品，請由管理者在後台「團隊」頁把你的帳號設為行政助理。
          </p>
          <a href="/" className="mt-6 inline-block text-sm text-ochre hover:underline">
            ← 回到網站
          </a>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/works" component={Works} />
      <Route path="/works/:slug" component={ArtworkDetail} />
      <Route path="/about" component={About} />
      <Route path="/contact" component={Contact} />
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />

      <Route path="/admin">
        <AdminOnly>
          <AdminOverview />
        </AdminOnly>
      </Route>
      <Route path="/admin/artworks">
        <AdminOnly>
          <AdminArtworks />
        </AdminOnly>
      </Route>
      <Route path="/admin/artworks/new">
        <AdminOnly>
          <AdminArtworkEditor />
        </AdminOnly>
      </Route>
      <Route path="/admin/artworks/:id">
        <AdminOnly>
          <AdminArtworkEditor />
        </AdminOnly>
      </Route>
      <Route path="/admin/buyers">
        <AdminOnly>
          <AdminBuyers />
        </AdminOnly>
      </Route>
      <Route path="/admin/team">
        <AdminOnly>
          <AdminTeam />
        </AdminOnly>
      </Route>
      <Route path="/admin/inquiries">
        <AdminOnly>
          <AdminInquiries />
        </AdminOnly>
      </Route>

      <Route>
        {() => (
          <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-5">
            <p className="eyebrow">404</p>
            <h1 className="font-serif text-2xl text-ink">找不到這個頁面</h1>
            <a href="/" className="text-sm text-ochre hover:underline">
              ← 回到首頁
            </a>
          </div>
        )}
      </Route>
    </Switch>
  );
}
