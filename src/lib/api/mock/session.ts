import type { AdminRole, CurrentAdmin } from "../types";

const adminsByRole: Record<AdminRole, CurrentAdmin> = {
  super_admin: { id: "ADM-001", name: "Admin A.", email: "admin-a@example.com", role: "super_admin", roles: ["super_admin"] },
  finance_admin: { id: "ADM-002", name: "Finance Admin", email: "finance@example.com", role: "finance_admin", roles: ["finance_admin"] },
  compliance_officer: { id: "ADM-003", name: "Compliance Officer", email: "compliance@example.com", role: "compliance_officer", roles: ["compliance_officer"] },
  dispute_arbitrator: { id: "ADM-004", name: "Dispute Arbitrator", email: "disputes@example.com", role: "dispute_arbitrator", roles: ["dispute_arbitrator"] },
  support_agent: { id: "ADM-900", name: "Support Agent", email: "support@example.com", role: "support_agent", roles: ["support_agent"] },
};

let role: AdminRole = "super_admin";

export function setMockRole(next: AdminRole) {
  role = next;
}

export const mockCurrentAdmin = (): CurrentAdmin => adminsByRole[role];
