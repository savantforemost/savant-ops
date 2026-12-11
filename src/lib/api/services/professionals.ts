import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { db } from "../mock/db";
import { forbidden, recordAudit, requireReason } from "../mock/guard";
import { mockCurrentAdmin } from "../mock/session";
import { delay, fail, inList, matches, notFound, nowIso, paginate } from "../mock/utils";
import type { ListProfessionalsParams, Paginated, Professional } from "../types";

export function listProfessionals(params: ListProfessionalsParams = {}): Promise<Paginated<Professional>> {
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
  return http<Paginated<Professional>>(endpoints.professionals, { query: { ...params } });
}

export function getProfessional(id: string): Promise<Professional> {
  if (USE_MOCKS) {
    const pro = db.professionals.find((p) => p.id === id);
    return pro ? delay(pro) : notFound("Professional");
  }
  return http<Professional>(endpoints.professional(id));
}

/** SUPER_ADMIN only; the professional must already be VERIFIED. */
export function grantCertification(id: string, reason: string): Promise<Professional> {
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
  return http<Professional>(endpoints.certification(id), { method: "POST", body: { reason } });
}

export function revokeCertification(id: string, reason: string): Promise<Professional> {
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
  return http<Professional>(endpoints.certification(id), { method: "DELETE", body: { reason } });
}
