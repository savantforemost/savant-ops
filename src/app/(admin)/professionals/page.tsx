import type { Metadata } from "next";
import { ProfessionalsView } from "@/features/professionals/professionals-view";

export const metadata: Metadata = { title: "Professionals" };

export default function Page() {
  return <ProfessionalsView />;
}
