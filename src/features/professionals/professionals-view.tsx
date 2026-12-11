"use client";

import { useState } from "react";
import { ListScreen } from "@/components/list/list-screen";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { Column } from "@/components/ui/data-table";
import { optionsOf, proStatus, proTier } from "@/config/statuses";
import { api, type Professional } from "@/lib/api";
import { ProfessionalDrawer } from "./professional-drawer";
import { checklistDone, checklistTotal } from "./shared";

const columns: Column<Professional>[] = [
  {
    key: "name",
    header: "Professional",
    width: "w-51",
    cell: (p) => (
      <span className="flex items-center gap-2">
        <Avatar name={p.name} src={p.avatarUrl} />
        <span className="truncate">{p.name}</span>
      </span>
    ),
  },
  { key: "service", header: "Service", width: "w-51", cell: (p) => p.service },
  { key: "area", header: "Area", width: "w-36", cell: (p) => p.area },
  { key: "status", header: "Status", width: "w-33", cell: (p) => <Badge {...proStatus[p.status]} /> },
  { key: "tier", header: "Tier", width: "w-45", cell: (p) => <Badge {...proTier[p.tier]} /> },
  { key: "checklist", header: "Checklist", cell: (p) => `${checklistDone(p)} / ${checklistTotal(p)}` },
];

const tabs = [
  { value: "all", label: "All professionals" },
  { value: "id_checked", label: "ID Checked", params: { tier: ["id_checked"] } },
  { value: "savant_certified", label: "Savant Certified", params: { tier: ["savant_certified"] } },
  { value: "draft", label: "Draft", params: { tier: ["draft"] } },
];

const filters = [
  { key: "status", label: "Status", options: optionsOf(proStatus) },
  { key: "tier", label: "Verification tier", options: optionsOf(proTier) },
  { key: "area", label: "Service area", options: ["Enugu", "Ikeja", "Lekki", "Yaba"].map((a) => ({ value: a, label: a })) },
  {
    key: "service",
    label: "Service",
    options: ["AC repair", "Carpentry", "Cleaning", "Digital services", "Electrical", "Generator repair", "Painting", "Plumbing"].map((s) => ({ value: s, label: s })),
  },
];

export function ProfessionalsView() {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <>
      <ListScreen
        title="Professionals"
        description="Review go-live readiness and manage Savant Certified status."
        entity="professionals"
        tabs={tabs}
        filters={filters}
        fetch={api.professionals.listProfessionals}
        columns={columns}
        rowId={(p) => p.id}
        rowLabel={(p) => p.name}
        onRowClick={(p) => setOpenId(p.id)}
      />
      <ProfessionalDrawer proId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
