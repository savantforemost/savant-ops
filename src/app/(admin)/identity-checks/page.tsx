import type { Metadata } from "next";
import { IdentityChecksView } from "@/features/identity-checks/identity-checks";

export const metadata: Metadata = { title: "Identity checks" };

export default function Page() {
  return <IdentityChecksView />;
}
