"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderTree, Plus } from "lucide-react";
import { ListScreen } from "@/components/list/list-screen";
import { RecordPage } from "@/components/record/record-page";
import { useCan } from "@/components/session/session-provider";
import { ActionDialog } from "@/components/ui/action-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { TextInput } from "@/components/ui/field";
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
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CatalogCategory | null>(null);
  const { data: categories, refetch: refetchCategories } = useApi(
    () => (categoriesOpen ? api.categories.list() : Promise.resolve([])),
    [categoriesOpen],
  );

  return (
    <>
      <ListScreen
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
            <div className="flex items-center gap-2">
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
          <div className="flex items-center justify-between gap-3">
            <p className="text-body-sm text-fg-muted">Create or rename marketplace trade categories.</p>
            <Button variant="primary" size="md" onClick={() => setAddingCategory(true)}>
              <Plus className="size-3.75" aria-hidden />
              Add category
            </Button>
          </div>
          <div className="space-y-2.5">
            {!categories || categories.length === 0 ? (
              <p className="text-body-sm text-fg-muted">No categories found yet.</p>
            ) : (
              categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-ui font-medium text-fg">{cat.name}</p>
                    <p className="truncate text-caption text-fg-muted">{cat.slug}</p>
                  </div>
                  <Button variant="neutral" size="md" onClick={() => setEditingCategory(cat)}>
                    Rename
                  </Button>
                </div>
              ))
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

      {adding && (
        <ActionDialog
          open
          onClose={() => setAdding(false)}
          title="Add trade service"
          description="Create a new service in the catalogue. Set price floor to 0 to allow any amount."
          initialValues={{ name: "", slug: "", priceFloorNaira: "0" }}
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
              <TextInput
                label="Minimum price floor (NGN)"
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
          submit={(v) =>
            api.services.create({
              name: v.name.trim(),
              slug: v.slug.trim(),
              minLaborSubunits: String(Math.round(Number(v.priceFloorNaira || "0") * 100)),
            })
          }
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
            <div className="flex justify-end">
              <Button variant="primary" size="lg" onClick={() => setEditing(s)}>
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
                label="Minimum price floor (NGN)"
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
