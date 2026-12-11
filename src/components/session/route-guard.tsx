"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Lock } from "lucide-react";
import { PageContent } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { canOpenRoute, homeRoute } from "@/lib/permissions";
import { useCurrentAdmin } from "./session-provider";

/** Shows the page only if the current role may open it. */
export function RouteGuard({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}

function Guard({ children }: { children: ReactNode }) {
  const admin = useCurrentAdmin();
  const pathname = usePathname();
  // Keep the page in the tree while the session loads (Next.js validates
  // every segment for instant navigation), but hidden behind a skeleton.
  if (!admin) {
    return (
      <>
        <PageSkeleton />
        <div hidden>{children}</div>
      </>
    );
  }
  if (canOpenRoute(admin.role, pathname)) return children;
  return (
    <PageContent>
      <div className="flex flex-col items-start gap-4 rounded-card bg-lav p-6 text-brand">
        <Lock className="size-5" aria-hidden />
        <div>
          <h1 className="text-h4 font-medium">You do not have access to this page</h1>
          <p className="mt-1 text-body-sm">Your role can only view assigned records.</p>
        </div>
        <ButtonLink href={homeRoute(admin.role)} variant="primary" size="lg">
          Go to {homeRoute(admin.role) === "/users" ? "users" : "overview"}
        </ButtonLink>
      </div>
    </PageContent>
  );
}

function PageSkeleton() {
  return (
    <PageContent>
      <Skeleton className="h-13 w-72" />
      <Skeleton className="h-5 w-96" />
      <Skeleton className="mt-4 h-64 w-full" />
    </PageContent>
  );
}
