import type { Metadata } from "next";
import { DisputesView } from "@/features/disputes/disputes";

export const metadata: Metadata = { title: "Disputes" };

export default function Page() {
  return <DisputesView />;
}
