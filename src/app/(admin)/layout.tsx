import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-muted">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col bg-canvas">
        <Topbar />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
