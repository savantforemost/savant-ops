import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordSkeleton } from "@/components/record/record";
import { SupportRecord } from "@/features/support/support";

export const metadata: Metadata = { title: "Support case" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  // The id is URL data: read it inside Suspense so every link shares one prefetched shell.
  return (
    <Suspense fallback={<RecordSkeleton />}>
      <SupportRecord params={params} />
    </Suspense>
  );
}
