import type { Metadata } from "next";
import { Suspense } from "react";
import { ServerLogsView } from "@/features/server-logs/server-logs";

export const metadata: Metadata = { title: "Server logs" };

export default function Page() {
  return (
    <Suspense>
      <ServerLogsView />
    </Suspense>
  );
}
