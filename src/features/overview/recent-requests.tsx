"use client";

import { useRouter } from "next/navigation";
import { PageContent, PageHeader } from "@/components/layout/page-header";
import { useDetailCrumb } from "@/components/record/record";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { ErrorState } from "@/components/ui/error-state";
import { Pagination } from "@/components/ui/pagination";
import { jobStatus } from "@/config/statuses";
import { useApi } from "@/hooks/use-api";
import { api, type Job } from "@/lib/api";
import { formatDateTime, formatPeriod } from "@/lib/format";

const columns: Column<Job>[] = [
  { key: "id", header: "Job ID", width: "w-36", cell: (j) => j.id },
  { key: "service", header: "Service", width: "w-61", cell: (j) => j.service },
  { key: "client", header: "Client", width: "w-55", cell: (j) => j.clientName },
  { key: "status", header: "Status", width: "w-55", cell: (j) => <Badge {...jobStatus[j.status]} /> },
  { key: "created", header: "Created", cell: (j) => formatDateTime(j.createdAt) },
];

export function RecentRequestsView() {
  const router = useRouter();
  useDetailCrumb("Recent requests");
  const overview = useApi(() => api.overview.getOverview());
  const { data, error, isLoading, refetch } = useApi(() => api.overview.listRecentRequests());
  const period = overview.data?.period;

  return (
    <PageContent>
      <PageHeader title="Recent requests" description={period ? `Marketplace activity · ${formatPeriod(period.from, period.to)}` : "Marketplace activity"} />
      <h2 className="text-h4 font-normal text-fg">Recent requests</h2>
      {error && <ErrorState error={error} onRetry={refetch} />}
      <div>
        <DataTable
          columns={columns}
          rows={data?.items}
          isLoading={isLoading}
          rowId={(j) => j.id}
          rowLabel={(j) => j.id}
          onRowClick={(j) => router.push(`/jobs/${j.id}`)}
          empty="No recent requests."
        />
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={() => {}} />}
      </div>
    </PageContent>
  );
}
