import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { RouteGuard } from "@/components/session/route-guard";
import { SessionProvider } from "@/components/session/session-provider";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <div className="flex min-h-dvh bg-muted">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col bg-canvas">
          <Topbar />
          <main className="flex-1">
            <RouteGuard>{children}</RouteGuard>
          </main>
        </div>
      </div>
    </SessionProvider>
  );
}
