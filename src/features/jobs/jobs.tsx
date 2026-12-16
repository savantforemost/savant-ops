"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListScreen } from "@/components/list/list-screen";
import { RecordPage } from "@/components/record/record-page";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Callout } from "@/components/ui/callout";
import type { Column } from "@/components/ui/data-table";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { bookingLabel, jobStatus, optionsOf } from "@/config/statuses";
import { api, type Job } from "@/lib/api";
import { formatDateTime, formatNaira } from "@/lib/format";

const columns: Column<Job>[] = [
  { key: "id", header: "Job ID", width: "w-31", cell: (j) => j.id },
  { key: "service", header: "Service", width: "w-48.5", cell: (j) => j.service },
  {
    key: "client",
    header: "Client",
    width: "w-42.5",
    cell: (j) => (
      <span className="flex items-center gap-2">
        <Avatar name={j.clientName} src={j.clientAvatarUrl} />
        <span className="truncate">{j.clientName}</span>
      </span>
    ),
  },
  { key: "booking", header: "Booking", width: "w-35", cell: (j) => bookingLabel[j.bookingType] },
  { key: "status", header: "Status", width: "w-47.5", cell: (j) => <Badge {...jobStatus[j.status]} /> },
  { key: "updated", header: "Updated", width: "w-35", cell: (j) => formatDateTime(j.updatedAt) },
  { key: "offers", header: "Offers", cell: (j) => j.offers },
];

const services = ["AC repair", "Carpentry", "Cleaning", "Electrical", "Generator repair", "Painting", "Plumbing"];

export function JobsView() {
  const router = useRouter();
  return (
    <ListScreen
      title="Jobs"
      description="Track marketplace requests, direct bookings and accepted offers."
      entity="jobs"
      tabs={[
        { value: "all", label: "All jobs" },
        { value: "open", label: "Open", params: { status: ["open", "offers_received"] } },
        { value: "direct", label: "Direct bookings", params: { bookingType: ["direct"] } },
        { value: "accepted", label: "Accepted", params: { status: ["waiting_for_payment"] } },
        { value: "cancelled", label: "Cancelled", params: { status: ["cancelled"] } },
      ]}
      filters={[
        { key: "status", label: "Status", options: optionsOf(jobStatus) },
        { key: "bookingType", label: "Booking", options: optionsOf(bookingLabel) },
        { key: "service", label: "Service", options: services.map((s) => ({ value: s, label: s })) },
      ]}
      fetch={api.jobs.list}
      columns={columns}
      rowId={(j) => j.id}
      rowLabel={(j) => j.id}
      onRowClick={(j) => router.push(`/jobs/${j.id}`)}
    />
  );
}

export function JobRecord({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RecordPage
      params={params}
      fetch={api.jobs.get}
      what="Job"
      back={{ href: "/jobs", label: "Back to jobs" }}
      crumb={(j) => j.id}
      title={(j) => j.id}
      subtitle={(j) => `${j.service} · ${j.bookingType === "direct" ? "Direct booking" : "Marketplace request"}`}
      cards={(j) => (
        <>
          <KeyValueCard
            title="Job request"
            rows={[
              ["Client", <Link key="c" href={`/users/${j.clientId}`} className="hover:underline">{j.clientName}</Link>],
              ...(j.bookingType === "direct" ? [["Target professional", j.targetProfessional ?? "—"] as [string, string]] : []),
              ["Service area", j.serviceArea],
              ["Status", jobStatus[j.status].label],
              ["Booking window", j.bookingWindowHours ? `${j.bookingWindowHours} hours` : "Open marketplace"],
            ]}
          />
          {j.currentOffer ? (
            <KeyValueCard
              title="Current offer"
              rows={[
                ["Professional", j.currentOffer.professionalName],
                ["Labour", formatNaira(j.currentOffer.labour)],
                ["Materials", formatNaira(j.currentOffer.materials)],
                ["Total", formatNaira(j.currentOffer.total)],
                ["Payment", j.currentOffer.payment === "paid" ? "Paid" : "Awaiting payment"],
              ]}
            />
          ) : (
            <KeyValueCard
              title="Current offer"
              rows={[
                ["Offers received", j.offers],
                ["Accepted offer", "None yet"],
              ]}
            />
          )}
        </>
      )}
      footer={(j) =>
        j.bookingType === "direct" && (
          <Callout>
            Direct bookings open to the marketplace automatically after decline or the 24-hour window expires. Full service addresses are restricted.
          </Callout>
        )
      }
    />
  );
}
