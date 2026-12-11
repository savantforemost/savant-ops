import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Identity checks" };

export default function Page() {
  return <ComingSoon title="Identity checks" description="Review identity verification results." />;
}
