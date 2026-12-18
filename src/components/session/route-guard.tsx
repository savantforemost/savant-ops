"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { PageContent } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/card";
import { canOpenRoute, homeRoute } from "@/lib/permissions";
import { useCurrentAdmin } from "./session-provider";

/**
 * Strictly gates page mounting by role(s).
 * Never mounts unauthorized children (zero flash, zero background API calls)
 * and redirects straight to the role's home route.
 */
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
  const router = useRouter();
  const allowed = admin ? canOpenRoute(admin.roles, pathname) : false;

  useEffect(() => {
    if (admin && !allowed) {
      router.replace(homeRoute(admin.roles));
    }
  }, [admin, allowed, router]);

  if (!admin || !allowed) {
    return <PageSkeleton />;
  }

  return children;
}

function PageSkeleton() {
  return (
    <PageContent>
      <Skeleton className="h-10 w-full max-w-72 sm:h-13" />
      <Skeleton className="h-5 w-full max-w-96" />
      <Skeleton className="mt-4 h-64 w-full" />
    </PageContent>
  );
}
