import { endpoints, getActiveEnv, USE_MOCKS } from "../config";
import { http } from "../http";
import { db } from "../mock/db";
import { delay, inList, matches, notFound, paginate } from "../mock/utils";
import type {
  AuditEvent,
  Dispute,
  IdentityCheck,
  Job,
  ListAuditParams,
  ListCasesParams,
  ListIdentityChecksParams,
  ListJobsParams,
  ListServicesParams,
  ListTransactionsParams,
  Paginated,
  Service,
  SupportCase,
  Transaction,
} from "../types";

const toMajorUnits = (subunits: string | number | null | undefined, currency?: string): number => {
  if (subunits === null || subunits === undefined) return 0;
  const n = Number(subunits);
  if (!Number.isFinite(n)) return 0;
  const divisor = currency?.toUpperCase() === "RWF" ? 1 : 100;
  return Number((n / divisor).toFixed(divisor === 1 ? 0 : 2));
};

const toNaira = (subunits: string | number | null | undefined): number => toMajorUnits(subunits, "NGN");

/* ---------- Identity checks ---------- */

interface BackendKycItem {
  id: string;
  userId?: string;
  userFullName?: string | null;
  userAvatarUrl?: string | null;
  country: string;
  idType: string;
  provider: string;
  outcome: string | null;
  failureReason?: string | null;
  createdAt: string;
}

function mapKyc(c: BackendKycItem): IdentityCheck {
  const result = c.outcome === "PASSED" ? "verified" : c.outcome === "FAILED" ? "failed" : "pending";
  const providerStatus =
    c.outcome === "PASSED" ? "matched" : c.outcome === "FAILED" ? "check_failed" : "consent_pending";
  return {
    id: c.id,
    subjectId: c.userId ?? "—",
    subjectName: c.userFullName || (c.userId ? `User ${c.userId.slice(0, 8)}` : "Unknown"),
    subjectAvatarUrl: c.userAvatarUrl ?? undefined,
    method: c.idType === "BVN" ? "BVN" : "NIN",
    result,
    providerStatus,
    identifier: c.idType,
    consent: "recorded",
    environment: getActiveEnv() === "production" ? "Production" : "Sandbox",
    updatedAt: c.createdAt,
  };
}

export const identityChecks = {
  async list(params: ListIdentityChecksParams = {}): Promise<Paginated<IdentityCheck>> {
    if (USE_MOCKS) {
      return delay(
        paginate(
          db.identityChecks.filter(
            (c) =>
              inList(params.result, c.result) &&
              inList(params.method, c.method) &&
              inList(params.providerStatus, c.providerStatus) &&
              matches(params.search, c.subjectName, c.id),
          ),
          params,
        ),
      );
    }
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const outcome =
      params.result?.length === 1
        ? params.result[0] === "verified"
          ? "PASSED"
          : params.result[0] === "failed"
            ? "FAILED"
            : "ACTION_REQUIRED"
        : undefined;
    const res = await http<{ page: number; limit: number; verifications: BackendKycItem[] }>(
      endpoints.identityChecks,
      { query: { page, limit: pageSize, outcome } },
    );
    let items = res.verifications.map(mapKyc);
    if (params.result?.length) items = items.filter((c) => inList(params.result, c.result));
    if (params.method?.length) items = items.filter((c) => inList(params.method, c.method));
    if (params.providerStatus?.length) items = items.filter((c) => inList(params.providerStatus, c.providerStatus));
    if (params.search?.trim()) items = items.filter((c) => matches(params.search, c.subjectName, c.id, c.subjectId, c.identifier));
    return { items, total: items.length, page: res.page, pageSize: res.limit };
  },
  async get(id: string): Promise<IdentityCheck> {
    if (USE_MOCKS) {
      const item = db.identityChecks.find((row) => row.id === id);
      return item ? delay(item) : notFound("Identity check");
    }
    const page = await identityChecks.list({ page: 1, pageSize: 100 });
    const found = page.items.find((i) => i.id === id);
    if (!found) throw new Error("Identity check not found");
    return found;
  },
  async review(id: string, input: { outcome: "PASSED" | "FAILED"; reviewNotes: string }): Promise<void> {
    if (USE_MOCKS) return delay(undefined);
    await http(endpoints.reviewIdentityCheck(id), { method: "POST", body: input });
  },
};

/* ---------- Jobs ---------- */

interface BackendJob {
  id: string;
  jobCode: string;
  title: string;
  status: string;
  country?: string | null;
  clientId: string;
  clientName?: string | null;
  clientAvatarUrl?: string | null;
  proId?: string | null;
  totalAmountSubunits?: string | null;
  laborAmountSubunits?: string | null;
  materialsAmountSubunits?: string | null;
  createdAt: string;
  updatedAt: string;
}

function mapJob(j: BackendJob): Job {
  const statusMap: Record<string, Job["status"]> = {
    DRAFT: "open",
    REQUESTED: "open",
    QUOTED: "offers_received",
    PAYMENT_PENDING: "waiting_for_payment",
    FUNDED: "waiting_for_payment",
    IN_PROGRESS: "offers_received",
    COMPLETED_BY_PRO: "offers_received",
    RELEASED: "offers_received",
    CANCELLED: "cancelled",
    DISPUTED: "expired",
  };
  const totalSubunits = Number(j.totalAmountSubunits ?? 0);
  const hasAcceptedOffer =
    Boolean(j.proId) &&
    totalSubunits > 0 &&
    !["OPEN", "PENDING_ACCEPTANCE", "QUOTED"].includes(j.status);
  const paidStatuses = new Set([
    "ESCROW_HELD",
    "IN_PROGRESS",
    "COMPLETED_BY_PRO",
    "RELEASED",
    "DISPUTED",
  ]);
  return {
    id: j.id,
    service: `${j.jobCode} · ${j.title}`,
    clientId: j.clientId,
    clientName: j.clientName || `Client ${j.clientId.slice(0, 8)}`,
    clientAvatarUrl: j.clientAvatarUrl ?? undefined,
    targetProfessional: j.proId ? `Pro ${j.proId.slice(0, 8)}` : null,
    bookingType: j.proId ? "direct" : "marketplace",
    status: statusMap[j.status] ?? "open",
    offers: 0,
    serviceArea: j.country ?? "—",
    bookingWindowHours: null,
    currentOffer: hasAcceptedOffer
      ? {
          professionalName: j.proId ? `Pro ${j.proId.slice(0, 8)}` : "Assigned Pro",
          labour: toNaira(j.laborAmountSubunits),
          materials: toNaira(j.materialsAmountSubunits),
          total: toNaira(j.totalAmountSubunits),
          payment: paidStatuses.has(j.status) ? "paid" : "awaiting_payment",
        }
      : null,
    createdAt: j.createdAt,
    updatedAt: j.updatedAt,
  };
}

export const jobs = {
  async list(params: ListJobsParams = {}): Promise<Paginated<Job>> {
    if (USE_MOCKS) {
      return delay(
        paginate(
          db.jobs.filter(
            (j) =>
              inList(params.status, j.status) &&
              inList(params.bookingType, j.bookingType) &&
              inList(params.service, j.service) &&
              matches(params.search, j.id, j.service, j.clientName, j.targetProfessional),
          ),
          params,
        ),
      );
    }
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const res = await http<{ items: BackendJob[]; total: number; page: number; limit: number }>(
      endpoints.jobs,
      { query: { page, limit: pageSize, search: params.search } },
    );
    let items = res.items.map(mapJob);
    if (params.status?.length) items = items.filter((j) => inList(params.status, j.status));
    if (params.bookingType?.length) items = items.filter((j) => inList(params.bookingType, j.bookingType));
    const filtered = Boolean(params.status?.length || params.bookingType?.length);
    return { items, total: filtered ? items.length : res.total, page: res.page, pageSize: res.limit };
  },
  async get(id: string): Promise<Job> {
    if (USE_MOCKS) {
      const item = db.jobs.find((row) => row.id === id);
      return item ? delay(item) : notFound("Job");
    }
    return mapJob(await http<BackendJob>(endpoints.job(id)));
  },
};

/* ---------- Service catalogue ---------- */

interface BackendService {
  id: string;
  name: string;
  slug: string;
  minLaborSubunits?: string | number | null;
  isActive?: boolean;
  updatedAt?: string;
}

function mapService(s: BackendService): Service {
  const floor = s.minLaborSubunits != null ? toNaira(s.minLaborSubunits) : null;
  return {
    id: s.id,
    name: s.name,
    category: s.slug,
    market: "Global",
    status: s.isActive === false ? "disabled" : "active",
    priceFloor: floor,
    fixedPricing: "Custom quote",
    typicalPriceRange: floor && floor > 0 ? `From ${floor.toLocaleString()}` : "Any amount",
    availability: "Active",
    updatedAt: s.updatedAt ?? new Date().toISOString(),
  };
}

export const services = {
  async list(params: ListServicesParams = {}): Promise<Paginated<Service>> {
    if (USE_MOCKS) {
      return delay(
        paginate(
          db.services.filter(
            (s) =>
              inList(params.status, s.status) &&
              inList(params.category, s.category) &&
              matches(params.search, s.name, s.category),
          ),
          params,
        ),
      );
    }
    const raw = await http<BackendService[] | { items: BackendService[] }>(endpoints.services);
    const list = Array.isArray(raw) ? raw : (raw.items ?? []);
    const filtered = list
      .map(mapService)
      .filter((s) => inList(params.status, s.status) && matches(params.search, s.name, s.category));
    return paginate(filtered, params);
  },
  async get(id: string): Promise<Service> {
    if (USE_MOCKS) {
      const item = db.services.find((row) => row.id === id);
      return item ? delay(item) : notFound("Service");
    }
    return mapService(await http<BackendService>(endpoints.service(id)));
  },
  async create(input: { name: string; slug: string; minLaborSubunits: string }): Promise<Service> {
    if (USE_MOCKS) {
      return delay(mapService({ id: input.slug, name: input.name, slug: input.slug, minLaborSubunits: input.minLaborSubunits, isActive: true }));
    }
    return mapService(await http<BackendService>(endpoints.services, { method: "POST", body: input }));
  },
  async update(id: string, input: { name?: string; minLaborSubunits?: string; isActive?: boolean }): Promise<Service> {
    if (USE_MOCKS) {
      const existing = db.services.find((s) => s.id === id);
      return delay(existing ?? mapService({ id, name: input.name ?? "Service", slug: id, minLaborSubunits: input.minLaborSubunits }));
    }
    return mapService(await http<BackendService>(endpoints.service(id), { method: "PATCH", body: input }));
  },
  async bulkUpdateFloor(input: {
    minLaborSubunits: string;
    categoryId?: string;
    onlyActive?: boolean;
  }): Promise<{ updatedCount: number; minLaborSubunits: string; categoryId: string | null }> {
    if (USE_MOCKS) {
      return delay({
        updatedCount: db.services.length,
        minLaborSubunits: input.minLaborSubunits,
        categoryId: input.categoryId ?? null,
      });
    }
    return http<{ updatedCount: number; minLaborSubunits: string; categoryId: string | null }>(
      endpoints.bulkServiceFloor,
      { method: "PATCH", body: input },
    );
  },
};

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  isActive?: boolean;
}

export interface CatalogCategoryWithServices extends CatalogCategory {
  services: Array<{ id: string; name: string; slug: string }>;
}

export const categories = {
  async list(): Promise<CatalogCategory[]> {
    if (USE_MOCKS) {
      return delay([
        { id: "home-services", name: "Home services", slug: "home-services", isActive: true },
      ]);
    }
    const raw = await http<CatalogCategory[] | { items: CatalogCategory[] }>(endpoints.categories);
    return Array.isArray(raw) ? raw : (raw.items ?? []);
  },
  async getWithServices(id: string): Promise<CatalogCategoryWithServices> {
    if (USE_MOCKS) {
      return delay({ id, name: id, slug: id, services: [] });
    }
    const raw = await http<CatalogCategoryWithServices>(endpoints.category(id));
    return { ...raw, services: raw.services ?? [] };
  },
  async create(input: { name: string; slug: string; description?: string }): Promise<CatalogCategory> {
    if (USE_MOCKS) {
      return delay({ id: input.slug, name: input.name, slug: input.slug, description: input.description, isActive: true });
    }
    return http<CatalogCategory>(endpoints.categories, { method: "POST", body: input });
  },
  async update(id: string, input: { name?: string; description?: string; isActive?: boolean }): Promise<CatalogCategory> {
    if (USE_MOCKS) {
      return delay({ id, name: input.name ?? "Category", slug: id, description: input.description, isActive: input.isActive ?? true });
    }
    return http<CatalogCategory>(endpoints.category(id), { method: "PATCH", body: input });
  },
  async linkService(categoryId: string, serviceId: string): Promise<{ success: boolean; message: string }> {
    if (USE_MOCKS) return delay({ success: true, message: "Linked" });
    return http(`${endpoints.category(categoryId)}/services`, {
      method: "POST",
      body: { serviceId },
    });
  },
  async unlinkService(categoryId: string, serviceId: string): Promise<{ success: boolean; message: string }> {
    if (USE_MOCKS) return delay({ success: true, message: "Unlinked" });
    return http(`${endpoints.category(categoryId)}/services/${encodeURIComponent(serviceId)}`, {
      method: "DELETE",
    });
  },
};

/* ---------- Transactions / Escrow ---------- */

interface BackendLedgerEntry {
  id: string;
  transactionGroupId: string;
  entryType: string;
  accountType: string;
  amountSubunits: string;
  currency: string;
  createdAt: string;
}

interface BackendTransaction {
  id: string;
  jobId: string;
  status: string;
  lockedAmountSubunits: string;
  currency: string;
  providerReference: string | null;
  paymentMethod: string | null;
  updatedAt: string;
  ledgerEntries?: BackendLedgerEntry[];
}

function mapTransaction(t: BackendTransaction): Transaction {
  const statusMap: Record<string, Transaction["status"]> = {
    PENDING_DEPOSIT: "pending",
    HELD_IN_ESCROW: "held",
    PAYOUT_AUTHORIZED: "held",
    FROZEN_DISPUTE: "held",
    SETTLED: "held",
    REFUNDED: "refunded",
    SPLIT_SETTLED: "refunded",
  };
  const currency = t.currency || "NGN";
  const mappedLedger = t.ledgerEntries?.map((l) => ({
    id: l.id,
    transactionGroupId: l.transactionGroupId,
    entryType: l.entryType,
    accountType: l.accountType,
    amount: toMajorUnits(l.amountSubunits, l.currency || currency),
    currency: l.currency || currency,
    createdAt: l.createdAt,
  }));
  const commission =
    mappedLedger
      ?.filter((l) => l.accountType === "PLATFORM_REVENUE" && l.entryType === "CREDIT")
      .reduce((sum, l) => sum + l.amount, 0) ?? 0;
  const proPayout =
    mappedLedger
      ?.filter((l) => l.accountType === "PRO_PAYABLE" && l.entryType === "CREDIT")
      .reduce((sum, l) => sum + l.amount, 0) ?? 0;
  const type: Transaction["type"] =
    t.status === "REFUNDED" || t.status === "SPLIT_SETTLED"
      ? "refund"
      : t.status === "SETTLED" || t.status === "PAYOUT_AUTHORIZED"
        ? "pro_payout"
        : "client_payment";
  return {
    id: t.id,
    jobId: t.jobId,
    type,
    amount: toMajorUnits(t.lockedAmountSubunits, currency),
    currency: currency as Transaction["currency"],
    status: statusMap[t.status] ?? "pending",
    provider: t.paymentMethod ?? t.providerReference ?? null,
    releaseStatus: t.status,
    commission,
    proPayout,
    updatedAt: t.updatedAt,
    ledgerEntries: mappedLedger,
  };
}

export const transactions = {
  async list(params: ListTransactionsParams = {}): Promise<Paginated<Transaction>> {
    if (USE_MOCKS) {
      return delay(
        paginate(
          db.transactions.filter(
            (t) => inList(params.status, t.status) && inList(params.type, t.type) && matches(params.search, t.id, t.jobId),
          ),
          params,
        ),
      );
    }
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const res = await http<{ items: BackendTransaction[]; total: number; page: number; limit: number }>(
      endpoints.transactions,
      { query: { page, limit: pageSize, search: params.search } },
    );
    let items = res.items.map(mapTransaction);
    if (params.status?.length) items = items.filter((t) => inList(params.status, t.status));
    if (params.type?.length) items = items.filter((t) => inList(params.type, t.type));
    const filtered = Boolean(params.status?.length || params.type?.length);
    return { items, total: filtered ? items.length : res.total, page: res.page, pageSize: res.limit };
  },
  async get(id: string): Promise<Transaction> {
    if (USE_MOCKS) {
      const item = db.transactions.find((row) => row.id === id);
      return item ? delay(item) : notFound("Transaction");
    }
    return mapTransaction(await http<BackendTransaction>(endpoints.transaction(id)));
  },
};

/* ---------- Transfer outbox queue (payout/refund traceability & retry) ---------- */

export interface AdminTransferEvent {
  id: string;
  aggregateType: string;
  aggregateId: string;
  eventType: string;
  status: "PENDING" | "PROCESSING" | "DISPATCHED" | "FAILED";
  retryCount: number;
  lastError: string | null;
  amountSubunits: string | null;
  currency: string | null;
  jobId: string | null;
  createdAt: string;
  nextAttemptAt: string;
  dispatchedAt: string | null;
}

export const transfers = {
  async list(params: { status?: AdminTransferEvent["status"]; page?: number; limit?: number } = {}) {
    if (USE_MOCKS) {
      return delay({ items: [] as AdminTransferEvent[], total: 0, page: 1, limit: 20 });
    }
    return http<{ items: AdminTransferEvent[]; total: number; page: number; limit: number }>(
      endpoints.transfers,
      { query: { status: params.status, page: params.page ?? 1, limit: params.limit ?? 30 } },
    );
  },
  async retry(id: string): Promise<{ id: string; status: string; message: string }> {
    if (USE_MOCKS) return delay({ id, status: "PENDING", message: "Re-queued" });
    return http(endpoints.retryTransfer(id), { method: "POST", body: {} });
  },
};

/* ---------- Disputes ---------- */

interface BackendDispute {
  id: string;
  jobId: string;
  raisedByUserId: string;
  raisedByName?: string | null;
  raisedByAvatarUrl?: string | null;
  status: string;
  reasonCode: string;
  description: string;
  currency: string;
  evidenceDeadlineAt: string;
  resolvedAt?: string | null;
}

function mapDispute(d: BackendDispute): Dispute {
  const status: Dispute["status"] =
    d.status.startsWith("RESOLVED") ? "resolved" : d.status === "UNDER_REVIEW" ? "in_review" : "open";
  const msLeft = new Date(d.evidenceDeadlineAt).getTime() - Date.now();
  return {
    id: d.id,
    jobId: d.jobId,
    issue: `${d.reasonCode}: ${d.description}`,
    status,
    evidenceHoursRemaining: status === "resolved" ? null : Math.max(0, Math.round(msLeft / 3_600_000)),
    assignee: null,
    clientName: d.raisedByName || `User ${d.raisedByUserId.slice(0, 8)}`,
    clientAvatarUrl: d.raisedByAvatarUrl ?? undefined,
    professionalName: "Assigned Pro",
    clientStatement: d.description,
    proResponse: "—",
    funds: `${d.currency} Payment hold (${d.status})`,
  };
}

export const disputes = {
  async list(params: ListCasesParams = {}): Promise<Paginated<Dispute>> {
    if (USE_MOCKS) {
      return delay(
        paginate(
          db.disputes.filter(
            (d) => inList(params.status, d.status) && matches(params.search, d.id, d.jobId, d.issue, d.clientName, d.professionalName),
          ),
          params,
        ),
      );
    }
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const res = await http<{ items: BackendDispute[]; total: number; page: number; limit: number }>(
      endpoints.disputes,
      { query: { page, limit: pageSize } },
    );
    let items = res.items.map(mapDispute);
    if (params.status?.length) items = items.filter((d) => inList(params.status, d.status));
    return { items, total: res.total, page: res.page, pageSize: res.limit };
  },
  async get(id: string): Promise<Dispute> {
    if (USE_MOCKS) {
      const item = db.disputes.find((row) => row.id === id);
      return item ? delay(item) : notFound("Dispute");
    }
    return mapDispute(await http<BackendDispute>(endpoints.dispute(id)));
  },
  async resolve(
    id: string,
    input: {
      resolutionType: "FULL_PRO" | "FULL_CLIENT" | "SPLIT";
      resolutionNotes: string;
      proShareSubunits?: string;
      clientRefundSubunits?: string;
    },
  ): Promise<void> {
    if (USE_MOCKS) return delay(undefined);
    await http(endpoints.resolveDispute(id), { method: "PATCH", body: input });
  },
};

/* ---------- Support cases ---------- */

interface BackendSupportCase {
  id: string;
  caseCode: string;
  requesterName: string;
  issue: string;
  status: SupportCase["status"];
  channel: string;
  assignee: string | null;
  callbackSla: string | null;
  escalation: string;
  createdAt: string;
}

function mapSupportCase(c: BackendSupportCase): SupportCase {
  return {
    id: c.id,
    requesterName: c.requesterName,
    issue: `${c.caseCode} · ${c.issue}`,
    status: c.status,
    channel: c.channel,
    assignee: c.assignee,
    callbackSla: c.callbackSla,
    escalation: c.escalation,
    createdAt: c.createdAt,
  };
}

export const supportCases = {
  async list(params: ListCasesParams = {}): Promise<Paginated<SupportCase>> {
    if (USE_MOCKS) {
      return delay(
        paginate(
          db.supportCases.filter(
            (c) => inList(params.status, c.status) && matches(params.search, c.id, c.requesterName, c.issue),
          ),
          params,
        ),
      );
    }
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const statusParam = params.status?.length === 1 ? params.status[0] : undefined;
    const res = await http<{ items: BackendSupportCase[]; total: number; page: number; limit: number }>(
      endpoints.supportCases,
      { query: { page, limit: pageSize, status: statusParam, search: params.search } },
    );
    let items = res.items.map(mapSupportCase);
    if (params.status?.length) items = items.filter((c) => inList(params.status, c.status));
    return {
      items,
      total: params.status?.length && params.status.length > 1 ? items.length : res.total,
      page: res.page,
      pageSize: res.limit,
    };
  },
  async get(id: string): Promise<SupportCase> {
    if (USE_MOCKS) {
      const item = db.supportCases.find((row) => row.id === id);
      return item ? delay(item) : notFound("Support case");
    }
    return mapSupportCase(await http<BackendSupportCase>(endpoints.supportCase(id)));
  },
  async update(
    id: string,
    input: {
      status?: SupportCase["status"];
      assigneeName?: string | null;
      callbackSla?: string | null;
      escalation?: string;
      resolutionNote?: string | null;
    },
  ): Promise<SupportCase> {
    if (USE_MOCKS) {
      const item = db.supportCases.find((row) => row.id === id);
      return item ? delay({ ...item, ...input }) : notFound("Support case");
    }
    return mapSupportCase(
      await http<BackendSupportCase>(endpoints.supportCase(id), { method: "PATCH", body: input }),
    );
  },
};

/* ---------- Audit log ---------- */

interface BackendAuditLog {
  id: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown> | null;
  createdAt: string;
}

function mapAudit(e: BackendAuditLog): AuditEvent {
  return {
    id: e.id,
    event: e.action,
    category: e.action.toLowerCase().includes("certif") ? "certification" : "account_access",
    actor: { name: e.actorId ? `Staff ${e.actorId.slice(0, 8)}` : "System", role: "super_admin" },
    target: { id: e.targetId, label: `${e.targetType} · ${e.targetId.slice(0, 8)}` },
    result: "success",
    changes: Object.entries(e.details ?? {})
      .filter(([label]) => label !== "reason")
      .map(([label, value]) => ({
        label,
        value: typeof value === "string" ? value : JSON.stringify(value),
      })),
    reason: typeof e.details?.reason === "string" ? e.details.reason : null,
    at: e.createdAt,
  };
}

export const auditEvents = {
  async list(params: ListAuditParams = {}): Promise<Paginated<AuditEvent>> {
    if (USE_MOCKS) {
      return delay(
        paginate(
          db.auditEvents.filter(
            (e) =>
              inList(params.category, e.category) &&
              inList(params.result, e.result) &&
              matches(params.search, e.event, e.actor.name, e.target.id, e.target.label),
          ),
          params,
        ),
      );
    }
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const res = await http<{ data?: BackendAuditLog[]; items?: BackendAuditLog[]; logs?: BackendAuditLog[]; total?: number }>(
      endpoints.auditEvents,
      { query: { page, limit: pageSize, search: params.search } },
    );
    const rows = res.data ?? res.items ?? res.logs ?? [];
    let items = rows.map(mapAudit);
    if (params.category?.length) items = items.filter((e) => inList(params.category, e.category));
    if (params.result?.length) items = items.filter((e) => inList(params.result, e.result));
    const filtered = Boolean(params.category?.length || params.result?.length);
    return { items, total: filtered ? items.length : (res.total ?? rows.length), page, pageSize };
  },
  async get(id: string): Promise<AuditEvent> {
    if (USE_MOCKS) {
      const item = db.auditEvents.find((row) => row.id === id);
      return item ? delay(item) : notFound("Audit event");
    }
    const page = await auditEvents.list({ page: 1, pageSize: 100 });
    const found = page.items.find((i) => i.id === id);
    if (!found) throw new Error("Audit event not found");
    return found;
  },
  async forEntity(targetType: string, targetId: string): Promise<AuditEvent[]> {
    if (USE_MOCKS) {
      return delay(db.auditEvents.filter((e) => e.target.id === targetId));
    }
    const rows = await http<BackendAuditLog[]>(endpoints.auditEntity(targetType, targetId));
    return rows.map(mapAudit);
  },
  async forActor(actorId: string): Promise<AuditEvent[]> {
    if (USE_MOCKS) {
      return delay(db.auditEvents.filter((e) => e.actor.name.includes(actorId.slice(0, 6))));
    }
    const rows = await http<BackendAuditLog[]>(endpoints.auditActor(actorId));
    return rows.map(mapAudit);
  },
};
