import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Disputes" };

export default function Page() {
  return <ComingSoon title="Disputes" description="Planned: dispute cases between customers and professionals." />;
}
