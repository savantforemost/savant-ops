import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordSkeleton } from "@/components/record/record";
import { ProfessionalRecord } from "@/features/professionals/professional-record";

export const metadata: Metadata = { title: "Professional" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  // The id is URL data: read it inside Suspense so every link shares one prefetched shell.
  return (
    <Suspense fallback={<RecordSkeleton />}>
      <ProfessionalRecord params={params} />
    </Suspense>
  );
}
