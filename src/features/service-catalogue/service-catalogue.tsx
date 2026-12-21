"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderTree, Plus, SlidersHorizontal } from "lucide-react";
import { ListScreen } from "@/components/list/list-screen";
import { RecordPage } from "@/components/record/record-page";
import { useCan } from "@/components/session/session-provider";
import { ActionDialog } from "@/components/ui/action-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { Select, TextInput } from "@/components/ui/field";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { optionsOf, serviceStatus } from "@/config/statuses";
import { useApi } from "@/hooks/use-api";
import { api, type Service } from "@/lib/api";
import type { CatalogCategory } from "@/lib/api/services/records";
import { formatDate, formatNaira } from "@/lib/format";

const priceFloor = (s: Service) => (s.priceFloor === null || s.priceFloor === 0 ? "No floor (any amount)" : formatNaira(s.priceFloor));

const columns: Column<Service>[] = [
  { key: "name", header: "Service", width: "w-60", cell: (s) => s.name },
  { key: "category", header: "Slug", width: "w-50", cell: (s) => s.category },
  { key: "market", header: "Market", width: "w-40", cell: (s) => s.market },
  { key: "status", header: "Status", width: "w-37.5", cell: (s) => <Badge {...serviceStatus[s.status]} /> },
  { key: "floor", header: "Price floor", width: "w-36", cell: priceFloor },
  { key: "updated", header: "Updated", cell: (s) => formatDate(s.updatedAt) },
];

export function ServiceCatalogueView() {
  const router = useRouter();
  const canManage = useCan("catalog.manage");
  const [adding, setAdding] = useState(false);
  const [bulkFloorOpen, setBulkFloorOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CatalogCategory | null>(null);
  const [managingCatId, setManagingCatId] = useState<string | null>(null);
  const [selectedServiceToLink, setSelectedServiceToLink] = useState("");
  const [linkingBusy, setLinkingBusy] = useState(false);

  const { data: categories, refetch: refetchCategories } = useApi(
    () => (categoriesOpen || adding || bulkFloorOpen ? api.categories.list() : Promise.resolve([])),
    [categoriesOpen, adding, bulkFloorOpen],
  );
  const { data: managingCat, refetch: refetchManagingCat } = useApi(
    () => (managingCatId ? api.categories.getWithServices(managingCatId) : Promise.resolve(null)),
    [managingCatId],
  );
  const { data: allServicesPage } = useApi(
    () => (managingCatId ? api.services.list({ page: 1, pageSize: 200 }) : Promise.resolve(null)),
    [managingCatId],
  );

  async function handleLinkService() {
    if (!managingCatId || !selectedServiceToLink) return;
    setLinkingBusy(true);
    try {
      await api.categories.linkService(managingCatId, selectedServiceToLink);
      setSelectedServiceToLink("");
      refetchManagingCat();
    } finally {
      setLinkingBusy(false);
    }
  }

  async function handleUnlinkService(serviceId: string) {
    if (!managingCatId) return;
    setLinkingBusy(true);
    try {
      await api.categories.unlinkService(managingCatId, serviceId);
      refetchManagingCat();
    } finally {
      setLinkingBusy(false);
    }
  }

  return (
    <>
      <ListScreen
        key={refreshKey}
        title="Service catalogue"
        description="Manage the service taxonomy, categories, minimum price floors, and availability."
        entity="services"
        tabs={[
          { value: "all", label: "All services" },
          { value: "active", label: "Active", params: { status: ["active"] } },
          { value: "disabled", label: "Disabled", params: { status: ["disabled"] } },
        ]}
        filters={[{ key: "status", label: "Status", options: optionsOf(serviceStatus) }]}
        fetch={api.services.list}
        columns={columns}
        rowId={(s) => s.id}
        rowLabel={(s) => s.name}
        onRowClick={(s) => router.push(`/service-catalogue/${s.id}`)}
        actions={
          canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="neutral" onClick={() => setBulkFloorOpen(true)}>
                <SlidersHorizontal className="size-3.75" aria-hidden />
                Set all price floors
              </Button>
              <Button variant="neutral" onClick={() => setCategoriesOpen(true)}>
                <FolderTree className="size-3.75" aria-hidden />
                Categories
              </Button>
              <Button variant="primary" onClick={() => setAdding(true)}>
                <Plus className="size-3.75" aria-hidden />
                Add service
              </Button>
            </div>
          ) : undefined
        }
      />

      <Drawer
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
        title="Service categories"
      >
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-body-sm text-fg-muted">Create or rename marketplace trade categories.</p>
            <Button variant="primary" size="md" className="w-full sm:w-auto" onClick={() => setAddingCategory(true)}>
              <Plus className="size-3.75" aria-hidden />
              Add category
            </Button>
          </div>
          <div className="space-y-2.5">
            {!categories || categories.length === 0 ? (
              <p className="text-body-sm text-fg-muted">No categories found yet.</p>
            ) : (
              categories.map((cat) => {
                const isExpanded = managingCatId === cat.id;
                const linkedIds = new Set((managingCat?.services ?? []).map((s) => s.id));
                const availableServices = (allServicesPage?.items ?? []).filter((s) => !linkedIds.has(s.id));
                return (
                  <div
                    key={cat.id}
                    className="space-y-3 rounded-card border border-border bg-surface px-3 py-3 sm:px-4"
                  >
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-ui font-medium text-fg">{cat.name}</p>
                        <p className="truncate text-caption text-fg-muted">{cat.slug}</p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <Button
                          variant={isExpanded ? "primary" : "neutral"}
                          size="md"
                          onClick={() => {
                            setManagingCatId(isExpanded ? null : cat.id);
                            setSelectedServiceToLink("");
                          }}
                        >
                          Services
                        </Button>
                        <Button variant="neutral" size="md" onClick={() => setEditingCategory(cat)}>
                          Rename
                        </Button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="space-y-3 border-t border-border pt-3">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                          <div className="min-w-0 flex-1">
                            <Select
                              label="Add service to category"
                              placeholder={availableServices.length ? "Select a service…" : "All services already linked"}
                              value={selectedServiceToLink}
                              options={availableServices.map((s) => ({ value: s.id, label: s.name }))}
                              onChange={setSelectedServiceToLink}
                            />
                          </div>
                          <Button
                            variant="primary"
                            size="md"
                            className="w-full sm:w-auto"
                            disabled={!selectedServiceToLink || linkingBusy}
                            onClick={() => void handleLinkService()}
                          >
                            Add
                          </Button>
                        </div>

                        {!managingCat?.services.length ? (
                          <p className="text-caption text-fg-muted">No services linked to this category yet.</p>
                        ) : (
                          <div className="divide-y divide-border rounded-card border border-border">
                            {managingCat.services.map((svc) => (
                              <div key={svc.id} className="flex items-center justify-between gap-2 px-3 py-2 text-caption">
                                <span className="truncate text-fg">{svc.name}</span>
                                <button
                                  type="button"
                                  disabled={linkingBusy}
                                  onClick={() => void handleUnlinkService(svc.id)}
                                  className="shrink-0 font-medium text-danger hover:underline disabled:opacity-50"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Drawer>

      {addingCategory && (
        <ActionDialog
          open
          onClose={() => {
            setAddingCategory(false);
            refetchCategories();
          }}
          title="Add service category"
          description="Create a new top-level category for grouping trade services."
          initialValues={{ name: "", slug: "" }}
          fields={(v, set) => (
            <>
              <TextInput
                label="Category name"
                placeholder="e.g. Home Electrical"
                value={v.name}
                onChange={(e) => {
                  const name = e.target.value;
                  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
                  set({ name, slug: v.slug ? v.slug : slug });
                }}
                required
              />
              <TextInput
                label="Slug"
                placeholder="home-electrical"
                value={v.slug}
                onChange={(e) => set({ slug: e.target.value })}
                required
              />
            </>
          )}
          isValid={(v) => v.name.trim().length >= 2 && /^[a-z0-9-]+$/.test(v.slug.trim())}
          confirmLabel="Create category"
          submit={(v) => api.categories.create({ name: v.name.trim(), slug: v.slug.trim() })}
          success={(c) => ({
            title: "Category created",
            description: `${c.name} has been added to the catalogue.`,
          })}
          failureTitle="Could not create category"
        />
      )}

      {editingCategory && (
        <ActionDialog
          open
          onClose={() => {
            setEditingCategory(null);
            refetchCategories();
          }}
          title="Rename category"
          description={`Update the display name for ${editingCategory.name}.`}
          initialValues={{ name: editingCategory.name }}
          fields={(v, set) => (
            <TextInput
              label="Category name"
              value={v.name}
              onChange={(e) => set({ name: e.target.value })}
              required
            />
          )}
          isValid={(v) => v.name.trim().length >= 2}
          confirmLabel="Save name"
          submit={(v) => api.categories.update(editingCategory.id, { name: v.name.trim() })}
          success={(c) => ({
            title: "Category updated",
            description: `Category renamed to ${c.name}.`,
          })}
          failureTitle="Could not update category"
        />
      )}

      {bulkFloorOpen && (
        <ActionDialog
          open
          onClose={() => setBulkFloorOpen(false)}
          title="Set minimum price floor in bulk"
          description="Update the minimum labor price floor for all services (or one category) at once. Enter 0 to allow any amount."
          initialValues={{ priceFloorNaira: "0", categoryId: "__ALL__", scope: "active" }}
          fields={(v, set) => (
            <>
              <TextInput
                label="Minimum price floor (NGN)"
                type="number"
                min="0"
                placeholder="0"
                value={v.priceFloorNaira}
                onChange={(e) => set({ priceFloorNaira: e.target.value })}
                required
              />
              <Select
                label="Category scope"
                value={v.categoryId}
                options={[
                  { value: "__ALL__", label: "All categories (every service)" },
                  ...(categories ?? []).map((c) => ({ value: c.id, label: c.name })),
                ]}
                onChange={(categoryId) => set({ categoryId })}
              />
              <Select
                label="Service status"
                value={v.scope}
                options={[
                  { value: "active", label: "Active services only" },
                  { value: "all", label: "All services (including disabled)" },
                ]}
                onChange={(scope) => set({ scope })}
              />
            </>
          )}
          isValid={(v) => v.priceFloorNaira.trim() !== "" && Number(v.priceFloorNaira) >= 0 && !Number.isNaN(Number(v.priceFloorNaira))}
          confirmLabel="Apply to services"
          submit={async (v) => {
            const subunits = String(Math.round(Number(v.priceFloorNaira || "0") * 100));
            const res = await api.services.bulkUpdateFloor({
              minLaborSubunits: subunits,
              ...(v.categoryId && v.categoryId !== "__ALL__" ? { categoryId: v.categoryId } : {}),
              onlyActive: v.scope !== "all",
            });
            setRefreshKey((k) => k + 1);
            return res;
          }}
          success={(res) => ({
            title: "Price floors updated",
            description: `Updated ${res.updatedCount} service${res.updatedCount === 1 ? "" : "s"}.`,
          })}
          failureTitle="Could not update price floors"
        />
      )}

      {adding && (
        <ActionDialog
          open
          onClose={() => setAdding(false)}
          title="Add trade service"
          description="Create a new service in the catalogue. Set price floor to 0 to allow any amount."
          initialValues={{ name: "", slug: "", priceFloorNaira: "0", categoryId: "" }}
          fields={(v, set) => (
            <>
              <TextInput
                label="Service name"
                placeholder="e.g. AC Installation & Repair"
                value={v.name}
                onChange={(e) => {
                  const name = e.target.value;
                  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
                  set({ name, slug: v.slug ? v.slug : slug });
                }}
                required
              />
              <TextInput
                label="Slug"
                placeholder="ac-installation-repair"
                value={v.slug}
                onChange={(e) => set({ slug: e.target.value })}
                required
              />
              <Select
                label="Category (optional)"
                placeholder="Choose a category…"
                value={v.categoryId}
                options={(categories ?? []).map((c) => ({ value: c.id, label: c.name }))}
                onChange={(categoryId) => set({ categoryId })}
              />
              <TextInput
                label="Minimum price floor (base currency units)"
                type="number"
                min="0"
                placeholder="0"
                value={v.priceFloorNaira}
                onChange={(e) => set({ priceFloorNaira: e.target.value })}
              />
            </>
          )}
          isValid={(v) => v.name.trim().length >= 2 && /^[a-z0-9-]+$/.test(v.slug.trim()) && Number(v.priceFloorNaira) >= 0}
          confirmLabel="Create service"
          submit={async (v) => {
            const created = await api.services.create({
              name: v.name.trim(),
              slug: v.slug.trim(),
              minLaborSubunits: String(Math.round(Number(v.priceFloorNaira || "0") * 100)),
            });
            if (v.categoryId) {
              await api.categories.linkService(v.categoryId, created.id);
            }
            return created;
          }}
          success={(s) => ({
            title: "Service created",
            description: `${s.name} is now active in the catalogue.`,
          })}
          failureTitle="Could not create service"
        />
      )}
    </>
  );
}

export function ServiceRecord({ params }: { params: Promise<{ id: string }> }) {
  const canManage = useCan("catalog.manage");
  const [editing, setEditing] = useState<Service | null>(null);

  return (
    <>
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
                ["Slug", s.category],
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
                ["Typical price range", s.typicalPriceRange ?? "Any amount"],
                ["Availability", s.availability],
              ]}
            />
          </>
        )}
        footer={(s) =>
          canManage ? (
            <div className="flex sm:justify-end">
              <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={() => setEditing(s)}>
                Edit service
              </Button>
            </div>
          ) : null
        }
      />

      {editing && (
        <ActionDialog
          open
          onClose={() => setEditing(null)}
          title="Edit service"
          description={`Update ${editing.name}. Set price floor to 0 to allow any amount.`}
          initialValues={{
            name: editing.name,
            priceFloorNaira: String(editing.priceFloor ?? 0),
          }}
          fields={(v, set) => (
            <>
              <TextInput
                label="Service name"
                value={v.name}
                onChange={(e) => set({ name: e.target.value })}
                required
              />
              <TextInput
                label="Minimum price floor (base currency units)"
                type="number"
                min="0"
                value={v.priceFloorNaira}
                onChange={(e) => set({ priceFloorNaira: e.target.value })}
                required
              />
            </>
          )}
          isValid={(v) => v.name.trim().length >= 2 && Number(v.priceFloorNaira) >= 0}
          confirmLabel="Save changes"
          submit={(v) =>
            api.services.update(editing.id, {
              name: v.name.trim(),
              minLaborSubunits: String(Math.round(Number(v.priceFloorNaira || "0") * 100)),
            })
          }
          success={(s) => ({
            title: "Service updated",
            description: `${s.name} has been updated.`,
          })}
          failureTitle="Could not update service"
        />
      )}
    </>
  );
}
