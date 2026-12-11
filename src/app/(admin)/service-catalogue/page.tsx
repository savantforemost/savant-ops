import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Service catalogue" };

export default function Page() {
  return <ComingSoon title="Service catalogue" description="Manage the services offered on Savant." />;
}
