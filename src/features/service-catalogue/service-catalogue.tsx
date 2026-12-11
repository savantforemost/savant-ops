"use client";

import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { ListScreen } from "@/components/list/list-screen";
import { PlannedAction, RecordPage } from "@/components/record/record-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Column } from "@/components/ui/data-table";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { optionsOf, serviceStatus } from "@/config/statuses";
import { api, type Service } from "@/lib/api";
import { formatDate, formatNaira } from "@/lib/format";

const priceFloor = (s: Service) => (s.priceFloor === null ? "Not configured" : formatNaira(s.priceFloor));

const columns: Column<Service>[] = [
  { key: "name", header: "Service", width: "w-60", cell: (s) => s.name },
  { key: "category", header: "Category", width: "w-50", cell: (s) => s.category },
  { key: "market", header: "Market", width: "w-40", cell: (s) => s.market },
  { key: "status", header: "Status", width: "w-37.5", cell: (s) => <Badge {...serviceStatus[s.status]} /> },
  { key: "floor", header: "Price floor", width: "w-36", cell: priceFloor },
  { key: "updated", header: "Updated", cell: (s) => formatDate(s.updatedAt) },
];

export function ServiceCatalogueView() {
  const router = useRouter();
  return (
    <ListScreen
      title="Service catalogue"
      description="Manage the service taxonomy and availability by market."
      entity="services"
      tabs={[
        { value: "all", label: "All services" },
        { value: "active", label: "Active", params: { status: ["active"] } },
        { value: "disabled", label: "Disabled", params: { status: ["disabled"] } },
      ]}
      filters={[
        { key: "status", label: "Status", options: optionsOf(serviceStatus) },
        { key: "category", label: "Category", options: [{ value: "Home services", label: "Home services" }] },
      ]}
      fetch={api.services.list}
      columns={columns}
      rowId={(s) => s.id}
      rowLabel={(s) => s.name}
      onRowClick={(s) => router.push(`/service-catalogue/${s.id}`)}
      actions={
        <Button variant="primary" disabled title="Not available yet">
          <Plus className="size-3.75" aria-hidden />
          Add service
        </Button>
      }
    />
  );
}

export function ServiceRecord({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RecordPage
      params={params}
      fetch={api.services.get}
      what="Service"
      back={{ href: "/service-catalogue", label: "Back to service catalogue" }}
      crumb={(s) => s.name}
      title={(s) => s.name}
      subtitle={(s) => `Service catalogue · ${s.market}`}
      cards={(s) => (
        <>
          <KeyValueCard
            title="Service details"
            rows={[
              ["Category", s.category],
              ["Service", s.name],
              ["Status", serviceStatus[s.status].label],
              ["Market", s.market],
              ["Price floor", priceFloor(s)],
            ]}
          />
          <KeyValueCard
            title="Configuration"
            rows={[
              ["Fixed pricing", s.fixedPricing],
              ["Typical price range", s.typicalPriceRange ?? "No source data"],
              ["Availability", s.availability],
            ]}
          />
        </>
      )}
      footer={() => <PlannedAction>Edit service</PlannedAction>}
    />
  );
}
