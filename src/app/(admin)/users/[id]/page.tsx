import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordSkeleton } from "@/components/record/record";
import { UserRecord } from "@/features/users/user-record";

export const metadata: Metadata = { title: "User" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  // The id is URL data: read it inside Suspense so every link shares one prefetched shell.
  return (
    <Suspense fallback={<RecordSkeleton />}>
      <UserRecord params={params} />
    </Suspense>
  );
}
