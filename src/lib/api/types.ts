/**
 * Domain types shared by the UI and the API layer.
 * Shapes follow the Figma admin dashboard; align them with the backend
 * contract when it is published (this file and config.ts are the only
 * places that should need to change).
 */

export type ID = string;
/** ISO 8601 date or date-time string. */
export type ISODate = string;

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ListParams {
  page?: number;
  pageSize?: number;
  search?: string;
}

/* ---------- Session & roles ---------- */

export type AdminRole =
  | "super_admin"
  | "finance_admin"
  | "compliance_officer"
  | "dispute_arbitrator"
  | "support_agent";

export interface CurrentAdmin {
  id: ID;
  name: string;
  email: string;
  role: AdminRole;
  /** All RBAC roles assigned to this administrator (multi-role union). */
  roles: AdminRole[];
}

/* ---------- Users ---------- */

/** The single badge shown in the Users list. */
export type UserStatus = "verified" | "active" | "pending" | "suspended";
export type AccountStatus = "active" | "suspended";
export type IdentityStatus = "verified" | "pending" | "failed" | "not_started";
export type AccountType = "customer";

export interface UserSessionSummary {
  id: ID;
  deviceFingerprint: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  isRevoked: boolean;
  lastActiveAt: ISODate;
}

export interface UserKycSummary {
  id: ID;
  country: string;
  idType: string;
  outcome: string;
  failureReason: string | null;
  createdAt: ISODate;
}

export interface User {
  id: ID; // USR-00382
  name: string;
  email: string;
  avatarUrl?: string;
  /** Masked contact, e.g. "•••4021". The admin UI never receives full PII. */
  contact: string;
  status: UserStatus;
  accountStatus: AccountStatus;
  identityStatus: IdentityStatus;
  suspensionReason: string | null;
  location: string | null;
  market: string;
  joinedAt: ISODate;
  openRequests: number;
  professionalProfileId: ID | null;
  roles?: AdminRole[];
  sessions?: UserSessionSummary[];
  verifications?: UserKycSummary[];
  bankVerifications?: UserBankVerificationSummary[];
}

export interface UserBankVerificationSummary {
  id: ID;
  country: string;
  method: string;
  bankCode: string | null;
  accountNumberMasked: string;
  accountName: string;
  verifiedIdName: string;
  similarityScore: string;
  isApproved: boolean;
  createdAt: ISODate;
}

export interface ListUsersParams extends ListParams {
  status?: UserStatus[];
  identityStatus?: IdentityStatus[];
  location?: string[];
}

export interface CreateUserInput {
  name: string;
  email: string;
  phone: string;
  accountType: AccountType;
}

export interface DeleteUserInput {
  reason: string;
  /** Must equal the user's ID; guards against deleting the wrong account. */
  confirmId: string;
}

/* ---------- Professionals ---------- */

export type ProfessionalStatus = "verified" | "draft";
export type ProfessionalTier = "draft" | "id_checked" | "savant_certified";

export interface GoLiveChecklist {
  tradeService: boolean;
  serviceArea: boolean;
  identityCheck: boolean;
  payoutAccount: boolean;
}

export interface ActivityEntry {
  id: ID;
  at: ISODate;
  title: string;
  actor: string;
  note?: string;
}

export interface Professional {
  id: ID; // PRO-00383
  userId: ID;
  name: string;
  avatarUrl?: string;
  service: string;
  area: string; // Ikeja
  city: string; // Lagos
  status: ProfessionalStatus;
  tier: ProfessionalTier;
  isOnline?: boolean;
  latestKycId?: ID | null;
  checklist: GoLiveChecklist;
  /** Commission percentage, e.g. 15 or 20. */
  commission: number;
  certification: { grantedBy: string; grantedAt: ISODate } | null;
  activity: ActivityEntry[];
}

export interface ProfessionalFilters {
  status?: ProfessionalStatus[];
  tier?: ProfessionalTier[];
  area?: string[];
  service?: string[];
}

export interface ListProfessionalsParams extends ListParams, ProfessionalFilters {}

/* ---------- Identity checks ---------- */

export type IdentityResult = "verified" | "pending" | "failed";
export type ProviderStatus = "matched" | "consent_pending" | "check_failed";

export interface IdentityCheck {
  id: ID; // KYC-0231
  subjectId: ID;
  subjectName: string;
  subjectAvatarUrl?: string;
  method: "NIN" | "BVN";
  result: IdentityResult;
  providerStatus: ProviderStatus;
  /** Masked identifier, e.g. "•••••••1234". */
  identifier: string;
  consent: "recorded" | "pending";
  environment: string;
  updatedAt: ISODate;
}

export interface ListIdentityChecksParams extends ListParams {
  result?: IdentityResult[];
  method?: string[];
  providerStatus?: ProviderStatus[];
}

/* ---------- Jobs ---------- */

export type JobStatus = "open" | "offers_received" | "waiting_for_payment" | "expired" | "cancelled";
export type BookingType = "direct" | "marketplace";

export interface JobOffer {
  professionalName: string;
  labour: number;
  materials: number;
  total: number;
  payment: "awaiting_payment" | "paid";
}

export interface Job {
  id: ID; // SAV-01852
  service: string;
  clientId: ID;
  clientName: string;
  clientAvatarUrl?: string;
  targetProfessional: string | null;
  bookingType: BookingType;
  status: JobStatus;
  offers: number;
  serviceArea: string;
  bookingWindowHours: number | null;
  currentOffer: JobOffer | null;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface ListJobsParams extends ListParams {
  status?: JobStatus[];
  bookingType?: BookingType[];
  service?: string[];
}

/* ---------- Service catalogue ---------- */

export type ServiceStatus = "active" | "disabled";

export interface Service {
  id: ID; // generator-repair
  name: string;
  category: string;
  market: string;
  status: ServiceStatus;
  /** Minimum price in naira; null until configured. */
  priceFloor: number | null;
  fixedPricing: string;
  typicalPriceRange: string | null;
  availability: string;
  updatedAt: ISODate;
}

export interface ListServicesParams extends ListParams {
  status?: ServiceStatus[];
  category?: string[];
}

/* ---------- Payments (planned) ---------- */

export type TransactionType = "client_payment" | "pro_payout" | "refund";
export type TransactionStatus = "held" | "pending" | "refunded" | "failed";

export interface LedgerEntry {
  id: ID;
  transactionGroupId: ID;
  entryType: "DEBIT" | "CREDIT" | string;
  accountType: string;
  amount: number;
  currency: string;
  createdAt: ISODate;
}

export interface Transaction {
  id: ID; // TX-00182
  jobId: ID;
  type: TransactionType;
  amount: number;
  currency: string;
  status: TransactionStatus;
  provider: string | null;
  releaseStatus: string;
  commission: number;
  proPayout: number;
  updatedAt: ISODate;
  ledgerEntries?: LedgerEntry[];
}

export interface ListTransactionsParams extends ListParams {
  status?: TransactionStatus[];
  type?: TransactionType[];
}

/* ---------- Disputes (planned) ---------- */

export type CaseStatus = "open" | "in_review" | "resolved";

export interface Dispute {
  id: ID; // DSP-00051
  jobId: ID;
  issue: string;
  status: CaseStatus;
  /** Hours left to submit evidence; null once closed. */
  evidenceHoursRemaining: number | null;
  assignee: string | null;
  clientName: string;
  clientAvatarUrl?: string;
  professionalName: string;
  clientStatement: string;
  proResponse: string;
  funds: string;
}

export interface ListCasesParams extends ListParams {
  status?: CaseStatus[];
}

/* ---------- Support (planned) ---------- */

export interface SupportCase {
  id: ID; // HELP-01852
  requesterName: string;
  issue: string;
  status: CaseStatus;
  channel: string;
  assignee: string | null;
  callbackSla: string | null;
  escalation: string;
  createdAt: ISODate;
}

/* ---------- Audit log ---------- */

export type AuditCategory = "certification" | "account_access";

export interface AuditEvent {
  id: ID; // EVT-00041
  event: string; // "Certification granted"
  category: AuditCategory;
  actor: { name: string; role: AdminRole };
  target: { id: ID; label: string };
  result: "success" | "failed";
  changes: { label: string; value: string }[];
  reason: string | null;
  at: ISODate;
}

export interface ListAuditParams extends ListParams {
  category?: AuditCategory[];
  result?: AuditEvent["result"][];
}

/* ---------- Settings ---------- */

export interface TierLimitSetting {
  maxSingleJobSubunits: string;
  maxWindowTotalSubunits: string;
}

export interface CountryPricingSettings {
  country: string;
  currency: string;
  standardCommissionBps: number;
  proEliteCommissionBps: number;
  certifiedCommissionBps: number;
  lateCancellationFeeSubunits: string;
  stepUpPayoutThresholdSubunits: string | null;
  enforceKycSpendingLimits: boolean;
  tierLimits: {
    TIER_0_BASIC?: TierLimitSetting;
    TIER_1_VERIFIED?: TierLimitSetting;
    TIER_2_ENTERPRISE?: TierLimitSetting;
  } | null;
  autoReleaseHours: number;
  disputeEvidenceHours: number;
  disputeDualApprovalThresholdSubunits: string | null;
  updatedBy: string | null;
  updatedAt: ISODate | null;
}

export interface UpdateCountryPricingSettingsInput {
  standardCommissionBps?: number;
  proEliteCommissionBps?: number;
  certifiedCommissionBps?: number;
  lateCancellationFeeSubunits?: string;
  stepUpPayoutThresholdSubunits?: string | null;
  enforceKycSpendingLimits?: boolean;
  tierLimits?: CountryPricingSettings["tierLimits"];
  autoReleaseHours?: number;
  disputeEvidenceHours?: number;
  disputeDualApprovalThresholdSubunits?: string | null;
}

export interface WorkspaceSettings {
  market: string;
  currency: string;
  commission: { independent: number; certified: number };
  releaseCapabilitiesEnabled: boolean;
  privacy: string;
}

export interface Administrator {
  id: ID;
  name: string;
  email: string;
  role: AdminRole;
  roles?: AdminRole[];
  status: "active" | "invited";
  lastActiveAt: ISODate | null;
  twoFactorEnabled: boolean;
}

export interface InviteAdminInput {
  name: string;
  email: string;
  role: Exclude<AdminRole, "super_admin">;
}

export interface AdminSession {
  id: ID;
  device: string;
  location: string;
  lastActiveAt: ISODate;
  current: boolean;
}

/* ---------- Overview ---------- */

export interface Metric {
  label: string;
  value: number;
  caption: string;
}

export interface SeriesPoint {
  date: ISODate;
  value: number;
}

export interface ChartSeries {
  key: string;
  label: string;
  points: SeriesPoint[];
}

export interface BreakdownSlice {
  key: string;
  label: string;
  value: number;
}

export interface AttentionItem {
  key: string;
  label: string;
  count: number;
  href: string;
}

export interface Overview {
  period: { from: ISODate; to: ISODate };
  metrics: {
    registeredUsers: Metric;
    verifiedProfessionals: Metric;
    openRequests: Metric;
    awaitingPayment: Metric;
  };
  requestsAndOffers: ChartSeries[];
  identityVerification: ChartSeries[];
  openRequestsByType: BreakdownSlice[];
  needsAttention: AttentionItem[];
}

/* ---------- Global search ---------- */

export type SearchResultType =
  | "user"
  | "professional"
  | "job"
  | "identity_check"
  | "service"
  | "transaction"
  | "dispute"
  | "support_case";

/** One match from GET /admin/search?q=…, scoped by the backend to the admin's role. */
export interface SearchResult {
  type: SearchResultType;
  id: ID;
  title: string; // "Musa Abdullahi", "SAV-01852"
  subtitle: string; // "USR-00383 · Kano", "Generator repair · Ngozi Okafor"
}
