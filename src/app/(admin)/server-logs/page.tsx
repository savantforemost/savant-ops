import type { Metadata } from "next";
import { ServerLogsView } from "@/features/server-logs/server-logs";

export const metadata: Metadata = { title: "Server logs" };

export default function Page() {
  return <ServerLogsView />;
}
