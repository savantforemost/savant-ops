import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordSkeleton } from "@/components/record/record";
import { TransactionRecord } from "@/features/payments/payments";

export const metadata: Metadata = { title: "Transaction" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  // The id is URL data: read it inside Suspense so every link shares one prefetched shell.
  return (
    <Suspense fallback={<RecordSkeleton />}>
      <TransactionRecord params={params} />
    </Suspense>
  );
}
