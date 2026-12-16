import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { db } from "../mock/db";
import { forbidden, recordAudit, requireReason } from "../mock/guard";
import { mockCurrentAdmin } from "../mock/session";
import { delay, fail, inList, matches, notFound, nowIso, paginate } from "../mock/utils";
import type { CountryPricingSettings, ListProfessionalsParams, Paginated, Professional } from "../types";
import { listPricingSettings } from "./settings";
import { getUser } from "./users";

interface BackendProSummary {
  id: string;
  userId: string;
  businessName: string;
  status: string;
  country: string | null;
  city: string | null;
  state: string | null;
  isSavantCertified: boolean;
  isOnline?: boolean;
  primaryServiceName?: string | null;
  hasLocation?: boolean;
  hasPayoutAccount?: boolean;
  isIdentityVerified?: boolean;
  profilePhotoUrl?: string | null;
  createdAt: string;
}

interface BackendProDetail {
  id: string;
  userId: string;
  businessName: string;
  profilePhotoUrl?: string | null;
  status: string;
  country?: string | null;
  city?: string | null;
  state?: string | null;
  location?: { lat: number; lng: number } | null;
  accountNumberMasked?: string | null;
  isSavantCertified: boolean;
  isOnline?: boolean;
  savantCertifiedAt?: string | null;
  savantCertifiedByAdminId?: string | null;
  services?: Array<{ serviceName: string }>;
  createdAt: string;
}

function commissionPercentFor(
  country: string | null | undefined,
  isCertified: boolean,
  settingsMap: Map<string, CountryPricingSettings>,
): number {
  const code = (country ?? "NG").toUpperCase();
  const cfg = settingsMap.get(code) ?? settingsMap.values().next().value;
  if (!cfg) return 0;
  const bps = isCertified ? cfg.certifiedCommissionBps : cfg.standardCommissionBps;
  return Number((bps / 100).toFixed(2));
}

async function loadPricingMap(): Promise<Map<string, CountryPricingSettings>> {
  try {
    const list = await listPricingSettings();
    return new Map(list.map((c) => [c.country.toUpperCase(), c]));
  } catch {
    return new Map();
  }
}

function mapProSummary(p: BackendProSummary, pricingMap: Map<string, CountryPricingSettings>): Professional {
  const isVerified = p.status === "VERIFIED";
  const idOk = Boolean(p.isIdentityVerified) || isVerified;
  const tier = isVerified && p.isSavantCertified ? "savant_certified" : idOk ? "id_checked" : "draft";
  return {
    id: p.id,
    userId: p.userId,
    name: p.businessName,
    avatarUrl: p.profilePhotoUrl ?? undefined,
    service: p.primaryServiceName ?? "—",
    area: p.city ?? "—",
    city: p.state ?? p.country ?? "—",
    status: isVerified ? "verified" : "draft",
    tier,
    isOnline: Boolean(p.isOnline),
    checklist: {
      tradeService: Boolean(p.primaryServiceName || isVerified),
      serviceArea: Boolean(p.hasLocation ?? p.city ?? isVerified),
      identityCheck: Boolean(p.isIdentityVerified ?? isVerified),
      payoutAccount: Boolean(p.hasPayoutAccount ?? isVerified),
    },
    commission: commissionPercentFor(p.country, p.isSavantCertified, pricingMap),
    certification: p.isSavantCertified ? { grantedBy: "Super admin", grantedAt: p.createdAt } : null,
    activity: [],
  };
}

function mapProDetail(
  p: BackendProDetail,
  pricingMap: Map<string, CountryPricingSettings>,
  userIdentityVerified?: boolean,
  latestKycId?: string | null,
  userAvatarUrl?: string,
): Professional {
  const isVerified = p.status === "VERIFIED";
  const idOk = Boolean(userIdentityVerified) || isVerified;
  const tier = isVerified && p.isSavantCertified ? "savant_certified" : idOk ? "id_checked" : "draft";
  const primaryService = p.services?.[0]?.serviceName ?? "—";
  return {
    id: p.id,
    userId: p.userId,
    name: p.businessName,
    avatarUrl: p.profilePhotoUrl ?? userAvatarUrl ?? undefined,
    service: primaryService,
    area: p.city ?? "—",
    city: p.state ?? "—",
    status: isVerified ? "verified" : "draft",
    tier,
    isOnline: Boolean(p.isOnline),
    latestKycId: latestKycId ?? null,
    checklist: {
      tradeService: (p.services?.length ?? 0) > 0,
      serviceArea: Boolean(p.location),
      identityCheck: Boolean(userIdentityVerified || isVerified),
      payoutAccount: Boolean(p.accountNumberMasked),
    },
    commission: commissionPercentFor(p.country, p.isSavantCertified, pricingMap),
    certification: p.isSavantCertified
      ? {
          grantedBy: p.savantCertifiedByAdminId ?? "Super admin",
          grantedAt: p.savantCertifiedAt ?? p.createdAt,
        }
      : null,
    activity: [],
  };
}

export async function listProfessionals(params: ListProfessionalsParams = {}): Promise<Paginated<Professional>> {
  if (USE_MOCKS) {
    const items = db.professionals.filter(
      (p) =>
        inList(params.status, p.status) &&
        inList(params.tier, p.tier) &&
        inList(params.area, p.area) &&
        inList(params.service, p.service) &&
        matches(params.search, p.name, p.id, p.service, p.area),
    );
    return delay(paginate(items, params));
  }

  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 20;
  const statusFilter =
    params.status?.length === 1 ? (params.status[0] === "verified" ? "VERIFIED" : "DRAFT") : undefined;
  const certifiedFilter =
    params.tier?.length === 1 && params.tier[0] === "savant_certified" ? "true" : undefined;

  const [res, pricingMap] = await Promise.all([
    http<{ items: BackendProSummary[]; total: number; page: number; limit: number }>(
      endpoints.professionals,
      {
        query: { page, limit: pageSize, status: statusFilter, certified: certifiedFilter, search: params.search },
      },
    ),
    loadPricingMap(),
  ]);
  let items = res.items.map((p) => mapProSummary(p, pricingMap));
  if (params.tier?.length) items = items.filter((p) => inList(params.tier, p.tier));
  return { items, total: res.total, page: res.page, pageSize: res.limit };
}

export async function getProfessional(id: string): Promise<Professional> {
  if (USE_MOCKS) {
    const pro = db.professionals.find((p) => p.id === id);
    return pro ? delay(pro) : notFound("Professional");
  }
  const [detail, pricingMap] = await Promise.all([
    http<BackendProDetail>(endpoints.professional(id)),
    loadPricingMap(),
  ]);
  const user = await getUser(detail.userId).catch(() => null);
  const userIdentityVerified = user?.identityStatus === "verified";
  const latestKycId = user?.verifications?.[0]?.id ?? null;
  return mapProDetail(detail, pricingMap, userIdentityVerified, latestKycId, user?.avatarUrl);
}

/** SUPER_ADMIN only; the professional must already be VERIFIED. */
export async function grantCertification(id: string, reason: string): Promise<Professional> {
  if (USE_MOCKS) {
    const denied = forbidden("certification.manage") ?? requireReason(reason);
    if (denied) return denied;
    const pro = db.professionals.find((p) => p.id === id);
    if (!pro) return notFound("Professional");
    if (pro.status !== "verified" || pro.tier !== "id_checked") {
      return fail("The professional must be VERIFIED and ID Checked before certification.", 409, "not_eligible");
    }
    const admin = mockCurrentAdmin();
    const before = pro.commission;
    pro.tier = "savant_certified";
    pro.commission = db.workspace.commission.certified;
    pro.certification = { grantedBy: "Super admin", grantedAt: nowIso() };
    pro.activity.unshift({ id: `ACT-${Date.now()}`, at: nowIso(), title: "Savant Certified granted", actor: `${admin.name} · SUPER_ADMIN`, note: reason.trim() });
    recordAudit({
      event: "Certification granted",
      category: "certification",
      target: { id: pro.id, label: pro.name },
      changes: [
        { label: "Tier · before", value: "ID Checked" },
        { label: "Tier · after", value: "Savant Certified" },
        { label: "Commission", value: `${before}% → ${pro.commission}%` },
      ],
      reason: reason.trim(),
    });
    return delay(pro);
  }
  await http(endpoints.certification(id), { method: "PATCH" });
  return getProfessional(id);
}

export async function revokeCertification(id: string, reason: string): Promise<Professional> {
  if (USE_MOCKS) {
    const denied = forbidden("certification.manage") ?? requireReason(reason);
    if (denied) return denied;
    const pro = db.professionals.find((p) => p.id === id);
    if (!pro) return notFound("Professional");
    if (pro.tier !== "savant_certified") return fail("This professional is not Savant Certified.", 409, "not_certified");
    const admin = mockCurrentAdmin();
    const before = pro.commission;
    pro.tier = "id_checked";
    pro.commission = db.workspace.commission.independent;
    pro.certification = null;
    pro.activity.unshift({ id: `ACT-${Date.now()}`, at: nowIso(), title: "Savant Certified revoked", actor: `${admin.name} · SUPER_ADMIN`, note: reason.trim() });
    recordAudit({
      event: "Certification revoked",
      category: "certification",
      target: { id: pro.id, label: pro.name },
      changes: [
        { label: "Tier · before", value: "Savant Certified" },
        { label: "Tier · after", value: "ID Checked" },
        { label: "Commission", value: `${before}% → ${pro.commission}%` },
      ],
      reason: reason.trim(),
    });
    return delay(pro);
  }
  await http(endpoints.certification(id), { method: "DELETE" });
  return getProfessional(id);
}
