import { Check, ShieldCheck } from "lucide-react";
import type { BadgeSpec } from "@/components/ui/badge";
import type {
  AccountStatus,
  AuditEvent,
  BookingType,
  CaseStatus,
  IdentityResult,
  IdentityStatus,
  JobStatus,
  ProfessionalStatus,
  ProfessionalTier,
  ProviderStatus,
  ServiceStatus,
  TransactionStatus,
  TransactionType,
  UserStatus,
} from "@/lib/api/types";

/*
 * Labels and badge styles for every status in the app, in one place.
 * Colours follow the Figma export; "Open" is blue (info) everywhere.
 */

export const userStatus: Record<UserStatus, BadgeSpec> = {
  verified: { label: "Verified", tone: "success" },
  active: { label: "Active", tone: "success" },
  pending: { label: "Pending", tone: "pending" },
  suspended: { label: "Suspended", tone: "danger" },
};

export const accountStatusLabel: Record<AccountStatus, string> = { active: "Active", suspended: "Suspended" };

export const identityStatusLabel: Record<IdentityStatus, string> = {
  verified: "Verified",
  pending: "Pending",
  failed: "Failed",
  not_started: "Not started",
};

export const proStatus: Record<ProfessionalStatus, BadgeSpec> = {
  verified: { label: "Verified", tone: "success" },
  draft: { label: "Draft", tone: "neutral" },
};

export const proTier: Record<ProfessionalTier, BadgeSpec> = {
  id_checked: { label: "ID Checked", tone: "success" },
  savant_certified: { label: "Savant Certified", tone: "warning", icon: ShieldCheck },
  draft: { label: "Draft", tone: "neutral" },
};

/** "Independent artisan" / "Savant Company professional" */
export const proKind: Record<ProfessionalTier, string> = {
  id_checked: "Independent artisan",
  savant_certified: "Savant Company professional",
  draft: "Draft profile",
};

export const identityResult: Record<IdentityResult, BadgeSpec> = {
  verified: { label: "Verified", tone: "success" },
  pending: { label: "Pending", tone: "pending" },
  failed: { label: "Failed", tone: "danger" },
};

export const providerStatusLabel: Record<ProviderStatus, string> = {
  matched: "Matched",
  consent_pending: "Consent pending",
  check_failed: "Check failed",
};

export const jobStatus: Record<JobStatus, BadgeSpec> = {
  offers_received: { label: "Offers received", tone: "pending" },
  open: { label: "Open", tone: "info" },
  waiting_for_payment: { label: "Waiting for payment", tone: "warning" },
  expired: { label: "Expired", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

export const bookingLabel: Record<BookingType, string> = { direct: "Direct", marketplace: "Marketplace" };

export const serviceStatus: Record<ServiceStatus, BadgeSpec> = {
  active: { label: "Active", tone: "success" },
  disabled: { label: "Disabled", tone: "neutral" },
};

export const transactionStatus: Record<TransactionStatus, BadgeSpec> = {
  held: { label: "Held", tone: "pending", icon: ShieldCheck },
  pending: { label: "Pending", tone: "pending" },
  refunded: { label: "Refunded", tone: "info", icon: Check },
  failed: { label: "Failed", tone: "danger" },
};

export const transactionTypeLabel: Record<TransactionType, string> = {
  client_payment: "Client payment",
  pro_payout: "Pro payout",
  refund: "Refund",
};

export const caseStatus: Record<CaseStatus, BadgeSpec> = {
  open: { label: "Open", tone: "info" },
  in_review: { label: "In review", tone: "warning" },
  resolved: { label: "Resolved", tone: "success" },
};

export const auditResult: Record<AuditEvent["result"], BadgeSpec> = {
  success: { label: "Resolved", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
};

export const auditCategoryLabel: Record<AuditEvent["category"], string> = {
  certification: "Certification",
  account_access: "Account access",
};

/** Turn a status map into filter options. */
export const optionsOf = <K extends string>(map: Record<K, BadgeSpec | string>) =>
  (Object.keys(map) as K[]).map((value) => {
    const spec = map[value];
    return { value, label: typeof spec === "string" ? spec : spec.label };
  });
