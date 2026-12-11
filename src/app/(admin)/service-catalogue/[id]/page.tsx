import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordSkeleton } from "@/components/record/record";
import { ServiceRecord } from "@/features/service-catalogue/service-catalogue";

export const metadata: Metadata = { title: "Service" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  // The id is URL data: read it inside Suspense so every link shares one prefetched shell.
  return (
    <Suspense fallback={<RecordSkeleton />}>
      <ServiceRecord params={params} />
    </Suspense>
  );
}
