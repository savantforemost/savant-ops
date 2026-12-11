import type { Metadata } from "next";
import { RecentRequestsView } from "@/features/overview/recent-requests";

export const metadata: Metadata = { title: "Recent requests" };

export default function Page() {
  return <RecentRequestsView />;
}
