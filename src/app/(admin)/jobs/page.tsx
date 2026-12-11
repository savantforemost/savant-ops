import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Jobs" };

export default function Page() {
  return <ComingSoon title="Jobs" description="Track marketplace requests and direct bookings." />;
}
