import type { Metadata } from "next";
import { PaymentsView } from "@/features/payments/payments";

export const metadata: Metadata = { title: "Payments" };

export default function Page() {
  return <PaymentsView />;
}
