import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Audit log" };

export default function Page() {
  return <ComingSoon title="Audit log" description="A record of administrative actions." />;
}
