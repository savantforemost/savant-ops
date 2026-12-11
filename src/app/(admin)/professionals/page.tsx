import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Professionals" };

export default function Page() {
  return <ComingSoon title="Professionals" description="Review professional profiles and certification." />;
}
