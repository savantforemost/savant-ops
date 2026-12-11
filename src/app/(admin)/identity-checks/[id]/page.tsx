import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordSkeleton } from "@/components/record/record";
import { IdentityCheckRecord } from "@/features/identity-checks/identity-checks";

export const metadata: Metadata = { title: "Identity check" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  // The id is URL data: read it inside Suspense so every link shares one prefetched shell.
  return (
    <Suspense fallback={<RecordSkeleton />}>
      <IdentityCheckRecord params={params} />
    </Suspense>
  );
}
