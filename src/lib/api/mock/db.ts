import type {
  ActivityEntry,
  AdminSession,
  Administrator,
  AuditEvent,
  Dispute,
  IdentityCheck,
  Job,
  Overview,
  Professional,
  Service,
  SupportCase,
  Transaction,
  User,
  WorkspaceSettings,
} from "../types";

/*
 * In-memory mock database. Records are the illustrative examples from the
 * Figma admin dashboard (not real people). Mock services read and mutate
 * these arrays, so actions persist until the page is reloaded.
 */

const at = (day: number, time: string) => `2026-11-${String(day).padStart(2, "0")}T${time}:00+01:00`;

/* ---------- Overview ---------- */

const week = ["2026-11-21", "2026-11-22", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27"];
const series = (values: number[]) => values.map((value, i) => ({ date: week[i], value }));

const overview: Overview = {
  period: { from: "2026-11-21", to: "2026-11-27" },
  metrics: {
    registeredUsers: { label: "Registered users", value: 1284, caption: "All registered accounts" },
    verifiedProfessionals: { label: "Verified professionals", value: 186, caption: "24 certified professionals" },
    openRequests: { label: "Open requests", value: 48, caption: "12 direct bookings" },
    awaitingPayment: { label: "Awaiting payment", value: 16, caption: "Accepted offers" },
  },
  requestsAndOffers: [
    { key: "requests", label: "Requests", points: series([12, 19, 16, 28, 24, 34, 31]) },
    { key: "offers", label: "Offers", points: series([8, 13, 10, 18, 19, 25, 22]) },
  ],
  identityVerification: [
    { key: "verified", label: "Verified", points: series([4, 8, 7, 13, 15, 19, 21]) },
    { key: "failed", label: "Failed", points: series([2, 3, 1, 4, 3, 2, 2]) },
  ],
  openRequestsByType: [
    { key: "marketplace", label: "Marketplace", value: 36 },
    { key: "direct", label: "Direct bookings", value: 12 },
  ],
  needsAttention: [
    { key: "identity-failures", label: "Identity check failures", count: 8, href: "/identity-checks" },
    { key: "incomplete-pros", label: "Incomplete Pro profiles", count: 23, href: "/professionals" },
    { key: "expiring-bookings", label: "Direct bookings expiring", count: 5, href: "/jobs" },
  ],
};

/* ---------- Users ---------- */

type UserSeed = [id: string, name: string, contact: string, status: User["status"], location: string, joined: string, open: number, pro: string | null];

const userSeeds: UserSeed[] = [
  ["USR-00382", "Ngozi Okafor", "•••4021", "verified", "Enugu", "2026-11-27", 1, null],
  ["USR-00383", "Musa Abdullahi", "•••4022", "verified", "Kano", "2026-11-26", 1, "PRO-00383"],
  ["USR-00384", "Chidi Okeke", "•••4023", "verified", "Lagos", "2026-11-25", 1, "PRO-00384"],
  ["USR-00385", "Amina Bello", "•••4024", "verified", "Abuja", "2026-11-24", 1, "PRO-00385"],
  ["USR-00386", "Tobi Adeyemi", "•••4025", "active", "Enugu", "2026-11-23", 0, "PRO-00386"],
  ["USR-00387", "Ada Nwosu", "•••4026", "pending", "Kano", "2026-11-22", 0, null],
  ["USR-00388", "Emeka Obi", "•••4027", "suspended", "Lagos", "2026-11-21", 1, "PRO-00388"],
  ["USR-00389", "Fatima Yusuf", "•••4028", "verified", "Abuja", "2026-11-20", 1, "PRO-00389"],
];

const identityFor: Record<User["status"], User["identityStatus"]> = {
  verified: "verified",
  active: "not_started",
  pending: "pending",
  suspended: "failed",
};

const users: User[] = userSeeds.map(([id, name, contact, status, location, joinedAt, openRequests, pro]) => ({
  id,
  name,
  email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
  contact,
  status,
  accountStatus: status === "suspended" ? "suspended" : "active",
  identityStatus: identityFor[status],
  suspensionReason: status === "suspended" ? "Account review" : null,
  location,
  market: "Nigeria",
  joinedAt,
  openRequests,
  professionalProfileId: pro,
}));

/* ---------- Professionals ---------- */

const complete = { tradeService: true, serviceArea: true, identityCheck: true, payoutAccount: true };

const created = (name: string, when: string): ActivityEntry => ({
  id: `ACT-${name.replace(/\W/g, "")}-1`,
  at: when,
  title: "Professional profile created",
  actor: name,
});

type ProSeed = [id: string, name: string, service: string, area: string, city: string, tier: Professional["tier"], checklist: Professional["checklist"]];

const proSeeds: ProSeed[] = [
  ["PRO-00383", "Musa Abdullahi", "Generator repair", "Ikeja", "Lagos", "id_checked", complete],
  ["PRO-00384", "Chidi Okeke", "Electrical", "Yaba", "Lagos", "savant_certified", complete],
  ["PRO-00385", "Amina Bello", "Plumbing", "Lekki", "Lagos", "id_checked", complete],
  ["PRO-00388", "Emeka Obi", "Carpentry", "Enugu", "Enugu", "savant_certified", complete],
  ["PRO-00389", "Fatima Yusuf", "Cleaning", "Ikeja", "Lagos", "draft", { ...complete, identityCheck: false, payoutAccount: false }],
  ["PRO-00386", "Tobi Adeyemi", "Digital services", "Yaba", "Lagos", "id_checked", complete],
  ["PRO-00391", "Uche Eze", "AC repair", "Lekki", "Lagos", "draft", { ...complete, payoutAccount: false }],
  ["PRO-00392", "Ibrahim Ali", "Painting", "Enugu", "Enugu", "id_checked", complete],
];

const userIdByName = new Map(users.map((u) => [u.name, u.id]));

const professionals: Professional[] = proSeeds.map(([id, name, service, area, city, tier, checklist], i) => ({
  id,
  userId: userIdByName.get(name) ?? `USR-${id.slice(4)}`,
  name,
  service,
  area,
  city,
  status: tier === "draft" ? "draft" : "verified",
  tier,
  checklist,
  commission: tier === "savant_certified" ? 20 : 15,
  certification: tier === "savant_certified" ? { grantedBy: "Super admin", grantedAt: at(24, "11:00") } : null,
  activity: [created(name, at(25 - (i % 3), "09:30"))],
}));

professionals[0].activity = [
  {
    id: "ACT-musa-4",
    at: at(27, "14:22"),
    title: "Certification review prepared",
    actor: "Admin A. · SUPER_ADMIN",
    note: "Certification is pending an authorised decision.",
  },
  {
    id: "ACT-musa-3",
    at: at(27, "10:20"),
    title: "Identity check verified",
    actor: "Verification provider",
    note: "Provider result recorded; identity data masked.",
  },
  { id: "ACT-musa-2", at: at(26, "16:05"), title: "Payout account verified", actor: "System" },
  created("Musa Abdullahi", at(25, "09:30")),
];

/* ---------- Identity checks ---------- */

type KycSeed = [name: string, method: IdentityCheck["method"], result: IdentityCheck["result"], provider: IdentityCheck["providerStatus"]];

const kycSeeds: KycSeed[] = [
  ["Ngozi Okafor", "NIN", "verified", "matched"],
  ["Musa Abdullahi", "BVN", "pending", "consent_pending"],
  ["Chidi Okeke", "NIN", "verified", "matched"],
  ["Amina Bello", "BVN", "failed", "check_failed"],
  ["Tobi Adeyemi", "NIN", "pending", "matched"],
  ["Ada Nwosu", "BVN", "verified", "consent_pending"],
  ["Emeka Obi", "NIN", "failed", "matched"],
  ["Fatima Yusuf", "BVN", "verified", "check_failed"],
];

const identityChecks: IdentityCheck[] = kycSeeds.map(([name, method, result, providerStatus], i) => ({
  id: `KYC-${String(231 + i).padStart(4, "0")}`,
  subjectId: userIdByName.get(name) ?? "",
  subjectName: name,
  method,
  result,
  providerStatus,
  identifier: `•••••••${1234 + i * 1111}`.slice(0, 11),
  consent: providerStatus === "consent_pending" ? "pending" : "recorded",
  environment: "Staging",
  updatedAt: at(27 - i, "10:20"),
}));

/* ---------- Jobs ---------- */

type JobSeed = [id: string, service: string, client: string, booking: Job["bookingType"], status: Job["status"], hour: string, offers: number, target: string | null];

const jobSeeds: JobSeed[] = [
  ["SAV-01852", "Generator repair", "Ngozi Okafor", "direct", "offers_received", "14:20", 1, "Musa Abdullahi"],
  ["SAV-01851", "Plumbing", "Musa Abdullahi", "marketplace", "open", "13:20", 0, null],
  ["SAV-01850", "Electrical", "Chidi Okeke", "marketplace", "waiting_for_payment", "12:20", 2, null],
  ["SAV-01849", "Cleaning", "Amina Bello", "direct", "open", "11:20", 0, "Fatima Yusuf"],
  ["SAV-01848", "AC repair", "Tobi Adeyemi", "marketplace", "expired", "10:20", 0, null],
  ["SAV-01847", "Painting", "Ada Nwosu", "marketplace", "cancelled", "09:20", 1, null],
  ["SAV-01846", "Carpentry", "Emeka Obi", "direct", "offers_received", "08:20", 1, "Ibrahim Ali"],
  ["SAV-01845", "Generator repair", "Fatima Yusuf", "marketplace", "open", "07:20", 0, null],
];

const offers: Record<string, Job["currentOffer"]> = {
  "SAV-01852": { professionalName: "Musa Abdullahi", labour: 12000, materials: 6500, total: 18500, payment: "awaiting_payment" },
  "SAV-01850": { professionalName: "Chidi Okeke", labour: 15000, materials: 6000, total: 21000, payment: "awaiting_payment" },
  "SAV-01846": { professionalName: "Ibrahim Ali", labour: 9000, materials: 4000, total: 13000, payment: "awaiting_payment" },
};

function areaOf(proName: string | null) {
  const pro = professionals.find((p) => p.name === proName);
  return pro ? `${pro.area}, ${pro.city}` : "Ikeja, Lagos";
}

const jobs: Job[] = jobSeeds.map(([id, service, client, bookingType, status, hour, offerCount, target]) => ({
  id,
  service,
  clientId: userIdByName.get(client) ?? "",
  clientName: client,
  targetProfessional: target,
  bookingType,
  status,
  offers: offerCount,
  serviceArea: areaOf(target),
  bookingWindowHours: bookingType === "direct" ? 24 : null,
  currentOffer: offers[id] ?? null,
  createdAt: at(27, `${String(Number(hour.slice(0, 2)) - 1).padStart(2, "0")}${hour.slice(2)}`),
  updatedAt: at(27, hour),
}));

/* ---------- Service catalogue ---------- */

const serviceNames = ["Generator repair", "Plumbing", "Electrical", "AC & fridge", "Cleaning", "Painting", "Carpentry", "Other services"];

const services: Service[] = serviceNames.map((name) => ({
  id: name.toLowerCase().replace(/&/g, "and").replace(/\s+/g, "-"),
  name,
  category: "Home services",
  market: "Nigeria",
  status: name === "Other services" ? "disabled" : "active",
  priceFloor: null,
  fixedPricing: "Pending decision",
  typicalPriceRange: null,
  availability: "Market-specific",
  updatedAt: "2026-11-27",
}));

/* ---------- Payments ---------- */

const transactions: Transaction[] = [
  { id: "TX-00182", jobId: "SAV-01852", type: "client_payment", amount: 18500, currency: "NGN", status: "held", provider: null, releaseStatus: "Pending", commission: 15, proPayout: 15725, updatedAt: at(27, "14:22") },
  { id: "TX-00181", jobId: "SAV-01851", type: "pro_payout", amount: 15725, currency: "NGN", status: "pending", provider: null, releaseStatus: "Pending", commission: 15, proPayout: 15725, updatedAt: at(27, "12:15") },
  { id: "TX-00180", jobId: "SAV-01850", type: "refund", amount: 21000, currency: "NGN", status: "refunded", provider: null, releaseStatus: "Refunded to client", commission: 0, proPayout: 0, updatedAt: at(27, "10:48") },
  { id: "TX-00179", jobId: "SAV-01849", type: "pro_payout", amount: 13600, currency: "NGN", status: "failed", provider: null, releaseStatus: "Failed", commission: 15, proPayout: 13600, updatedAt: at(26, "16:10") },
];

/* ---------- Disputes ---------- */

const disputes: Dispute[] = [
  { id: "DSP-00051", jobId: "SAV-01852", issue: "Work not completed", status: "in_review", evidenceHoursRemaining: 24, assignee: "Trust team", clientName: "Ngozi Okafor", professionalName: "Musa Abdullahi", clientStatement: "Submitted", proResponse: "Pending", funds: "Held for review" },
  { id: "DSP-00050", jobId: "SAV-01849", issue: "Worker no-show", status: "open", evidenceHoursRemaining: 48, assignee: null, clientName: "Amina Bello", professionalName: "Fatima Yusuf", clientStatement: "Submitted", proResponse: "Not received", funds: "Held for review" },
  { id: "DSP-00049", jobId: "SAV-01848", issue: "Quality concern", status: "resolved", evidenceHoursRemaining: null, assignee: "Trust team", clientName: "Tobi Adeyemi", professionalName: "Uche Eze", clientStatement: "Submitted", proResponse: "Submitted", funds: "Released" },
];

/* ---------- Support ---------- */

const supportCases: SupportCase[] = [
  { id: "HELP-01852", requesterName: "Ngozi Okafor", issue: "Callback requested", status: "open", channel: "In-app", assignee: null, callbackSla: null, escalation: "If unsafe, route to Trust", createdAt: at(27, "14:22") },
  { id: "HELP-01851", requesterName: "Musa Abdullahi", issue: "Identity check issue", status: "in_review", channel: "In-app", assignee: "Support team", callbackSla: "4 hours", escalation: "If unsafe, route to Trust", createdAt: at(27, "12:15") },
  { id: "HELP-01850", requesterName: "Ada Nwosu", issue: "Account question", status: "resolved", channel: "In-app", assignee: "Support team", callbackSla: null, escalation: "If unsafe, route to Trust", createdAt: at(27, "10:48") },
];

/* ---------- Audit log ---------- */

const auditEvents: AuditEvent[] = [
  {
    id: "EVT-00041",
    event: "Certification granted",
    category: "certification",
    actor: { name: "Admin A.", role: "super_admin" },
    target: { id: "PRO-00383", label: "Musa Abdullahi" },
    result: "success",
    changes: [
      { label: "Tier · before", value: "ID Checked" },
      { label: "Tier · after", value: "Savant Certified" },
      { label: "Commission", value: "15% → 20%" },
    ],
    reason: "Certification review completed",
    at: at(27, "14:22"),
  },
  {
    id: "EVT-00040",
    event: "Certification revoked",
    category: "certification",
    actor: { name: "Admin A.", role: "super_admin" },
    target: { id: "PRO-00372", label: "Kunle Ade" },
    result: "success",
    changes: [
      { label: "Tier · before", value: "Savant Certified" },
      { label: "Tier · after", value: "ID Checked" },
      { label: "Commission", value: "20% → 15%" },
    ],
    reason: "Repeated quality complaints",
    at: at(27, "12:15"),
  },
  {
    id: "EVT-00039",
    event: "Account suspended",
    category: "account_access",
    actor: { name: "Admin B.", role: "administrator" },
    target: { id: "USR-00388", label: "Emeka Obi" },
    result: "success",
    changes: [
      { label: "Account status · before", value: "Active" },
      { label: "Account status · after", value: "Suspended" },
    ],
    reason: "Account review",
    at: at(27, "10:48"),
  },
  {
    id: "EVT-00038",
    event: "Certification attempt",
    category: "certification",
    actor: { name: "Admin B.", role: "administrator" },
    target: { id: "PRO-00391", label: "Uche Eze" },
    result: "failed",
    changes: [{ label: "Outcome", value: "Rejected: not permitted for Administrator" }],
    reason: null,
    at: at(26, "16:10"),
  },
];

/* ---------- Settings ---------- */

const workspace: WorkspaceSettings = {
  market: "Nigeria",
  currency: "NGN",
  commission: { independent: 15, certified: 20 },
  releaseCapabilitiesEnabled: false,
  privacy: "Masked by default",
};

const administrators: Administrator[] = [
  { id: "ADM-001", name: "Admin A.", email: "admin-a@example.com", role: "super_admin", status: "active", lastActiveAt: new Date().toISOString(), twoFactorEnabled: true },
  { id: "ADM-002", name: "Admin B.", email: "admin-b@example.com", role: "administrator", status: "active", lastActiveAt: at(27, "10:48"), twoFactorEnabled: false },
];

const sessions: AdminSession[] = [
  { id: "SES-1", device: "Windows 11 · Chrome", location: "Lagos, Nigeria", lastActiveAt: new Date().toISOString(), current: true },
  { id: "SES-2", device: "macOS · Safari", location: "Abuja, Nigeria", lastActiveAt: at(26, "15:40"), current: false },
];

export const db = {
  overview,
  users,
  professionals,
  identityChecks,
  jobs,
  services,
  transactions,
  disputes,
  supportCases,
  auditEvents,
  workspace,
  administrators,
  sessions,
};
