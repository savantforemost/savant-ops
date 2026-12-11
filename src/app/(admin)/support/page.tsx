import type { Metadata } from "next";
import { SupportView } from "@/features/support/support";

export const metadata: Metadata = { title: "Support" };

export default function Page() {
  return <SupportView />;
}
