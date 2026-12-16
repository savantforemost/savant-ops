import type { AdminRole } from "@/lib/api/types";

/**
 * Multi-role RBAC matching savantbackend's @Roles(...) decorators.
 * A staff member may hold one or more roles; permissions and visible routes
 * are the union across all assigned roles.
 */
export type Permission =
  | "records.view"
  | "accounts.suspend"
  | "users.manage"
  | "certification.manage"
  | "kyc.review"
  | "disputes.resolve"
  | "catalog.manage"
  | "pricing.manage"
  | "admins.manage"
  | "data.export";

type Access = "allowed" | "denied" | "requires_permission";

export const roles: AdminRole[] = [
  "super_admin",
  "finance_admin",
  "compliance_officer",
  "dispute_arbitrator",
  "support_agent",
];

const matrix: Record<Permission, Record<AdminRole, Access>> = {
  "records.view": {
    super_admin: "allowed",
    finance_admin: "allowed",
    compliance_officer: "allowed",
    dispute_arbitrator: "allowed",
    support_agent: "allowed",
  },
  "accounts.suspend": {
    super_admin: "allowed",
    finance_admin: "denied",
    compliance_officer: "allowed",
    dispute_arbitrator: "denied",
    support_agent: "denied",
  },
  "users.manage": {
    super_admin: "allowed",
    finance_admin: "denied",
    compliance_officer: "denied",
    dispute_arbitrator: "denied",
    support_agent: "denied",
  },
  "certification.manage": {
    super_admin: "allowed",
    finance_admin: "denied",
    compliance_officer: "denied",
    dispute_arbitrator: "denied",
    support_agent: "denied",
  },
  "kyc.review": {
    super_admin: "allowed",
    finance_admin: "denied",
    compliance_officer: "allowed",
    dispute_arbitrator: "denied",
    support_agent: "denied",
  },
  "disputes.resolve": {
    super_admin: "allowed",
    finance_admin: "denied",
    compliance_officer: "denied",
    dispute_arbitrator: "allowed",
    support_agent: "denied",
  },
  "catalog.manage": {
    super_admin: "allowed",
    finance_admin: "denied",
    compliance_officer: "denied",
    dispute_arbitrator: "denied",
    support_agent: "denied",
  },
  "pricing.manage": {
    super_admin: "allowed",
    finance_admin: "allowed",
    compliance_officer: "denied",
    dispute_arbitrator: "denied",
    support_agent: "denied",
  },
  "admins.manage": {
    super_admin: "allowed",
    finance_admin: "denied",
    compliance_officer: "denied",
    dispute_arbitrator: "denied",
    support_agent: "denied",
  },
  "data.export": {
    super_admin: "requires_permission",
    finance_admin: "denied",
    compliance_officer: "denied",
    dispute_arbitrator: "denied",
    support_agent: "denied",
  },
};

export const permissionLabels: Record<Permission, string> = {
  "records.view": "View assigned marketplace records",
  "accounts.suspend": "Suspend / restore accounts",
  "users.manage": "Create / delete users",
  "certification.manage": "Grant / revoke Pro certification",
  "kyc.review": "Approve / reject KYC checks",
  "disputes.resolve": "Resolve disputes & escrow splits",
  "catalog.manage": "Add / edit service catalogue & price floors",
  "pricing.manage": "Configure commission, fees & KYC limits",
  "admins.manage": "Manage staff roles & access",
  "data.export": "Export sensitive data",
};

export const permissionRows = (Object.keys(matrix) as Permission[]).map((permission) => ({
  permission,
  label: permissionLabels[permission],
  access: matrix[permission],
}));

export const roleLabel: Record<AdminRole, string> = {
  super_admin: "SUPER_ADMIN",
  finance_admin: "FINANCE_ADMIN",
  compliance_officer: "COMPLIANCE_OFFICER",
  dispute_arbitrator: "DISPUTE_ARBITRATOR",
  support_agent: "SUPPORT_AGENT",
};

export const roleTitle: Record<AdminRole, string> = {
  super_admin: "Super admin",
  finance_admin: "Finance admin",
  compliance_officer: "Compliance officer",
  dispute_arbitrator: "Dispute arbitrator",
  support_agent: "Support agent",
};

export const roleDescription: Record<AdminRole, string> = {
  super_admin: "Full access across all operations, team roles, pricing, catalogue, and certification.",
  finance_admin: "Manage pricing, fees, and spending limits; inspect escrow transactions and jobs.",
  compliance_officer: "Review KYC checks, suspend or restore accounts, and inspect audit logs.",
  dispute_arbitrator: "Review and resolve marketplace disputes and escrow splits.",
  support_agent: "Read-only access to users, professionals, jobs, and disputes.",
};

/** Route prefixes each role may open. `null` means every route. */
const routeAccess: Record<AdminRole, string[] | null> = {
  super_admin: null,
  finance_admin: ["/overview", "/jobs", "/payments", "/settings"],
  compliance_officer: ["/overview", "/users", "/professionals", "/identity-checks", "/payments", "/disputes", "/audit-log", "/settings"],
  dispute_arbitrator: ["/overview", "/jobs", "/disputes", "/settings"],
  support_agent: ["/users", "/professionals", "/jobs", "/disputes", "/settings"],
};

/** Detail-only cross-links a role may follow from a Dispute, Payment, or Risk Flag (not shown in sidebar). */
const detailOnlyAccess: Partial<Record<AdminRole, string[]>> = {
  finance_admin: ["/users/", "/professionals/", "/disputes/"],
  dispute_arbitrator: ["/users/", "/professionals/"],
};

type RoleInput = AdminRole | AdminRole[] | null | undefined;

function normalizeRoles(input: RoleInput): AdminRole[] {
  if (!input) return [];
  return Array.isArray(input) ? input : [input];
}

/** True when ANY assigned role has the permission outright. */
export function can(roleInput: RoleInput, permission: Permission): boolean {
  const list = normalizeRoles(roleInput);
  return list.some((r) => matrix[permission]?.[r] === "allowed");
}

export function canOpenRoute(roleInput: RoleInput, pathname: string): boolean {
  const list = normalizeRoles(roleInput);
  if (list.length === 0) return false;
  return list.some((r) => {
    const allowed = routeAccess[r];
    if (allowed === null) return true;
    if (allowed.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return true;
    const detailAllowed = detailOnlyAccess[r];
    return Boolean(detailAllowed?.some((prefix) => pathname.startsWith(prefix)));
  });
}

/** Sidebar items strictly mirror primary role routes — unauthorized or detail-only routes are never shown. */
export function showInNav(roleInput: RoleInput, href: string): boolean {
  const list = normalizeRoles(roleInput);
  if (list.length === 0) return false;
  return list.some((r) => {
    const allowed = routeAccess[r];
    return allowed === null || allowed.some((p) => href === p || href.startsWith(`${p}/`));
  });
}

export function homeRoute(roleInput: RoleInput): string {
  return canOpenRoute(roleInput, "/overview") ? "/overview" : "/users";
}

export function isReadOnlySupport(roleInput: RoleInput): boolean {
  const list = normalizeRoles(roleInput);
  return list.length === 1 && list[0] === "support_agent";
}
