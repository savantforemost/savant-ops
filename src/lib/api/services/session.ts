import { endpoints, USE_MOCKS } from "../config";
import { ApiError, http } from "../http";
import { mockCurrentAdmin } from "../mock/session";
import { delay } from "../mock/utils";
import type { AdminRole, CurrentAdmin } from "../types";

export function mapBackendRole(backendRole?: string | null): AdminRole | null {
  switch (backendRole) {
    case "SUPER_ADMIN":
      return "super_admin";
    case "FINANCE_ADMIN":
      return "finance_admin";
    case "COMPLIANCE_OFFICER":
      return "compliance_officer";
    case "DISPUTE_ARBITRATOR":
      return "dispute_arbitrator";
    case "SUPPORT_AGENT":
      return "support_agent";
    default:
      return null;
  }
}

export function mapBackendRoles(primary?: string | null, extra?: string[] | null): AdminRole[] {
  const raw = [primary, ...(Array.isArray(extra) ? extra : [])];
  const mapped = raw.map(mapBackendRole).filter((r): r is AdminRole => r !== null);
  return Array.from(new Set(mapped));
}

export function toBackendRole(role: AdminRole): string {
  return role.toUpperCase();
}

interface BackendProfile {
  id: string;
  fullName: string;
  email: string | null;
  role: string;
  roles?: string[];
}

interface BackendSignInResult {
  status: string;
  accessToken?: string;
  refreshToken?: string;
  user?: BackendProfile;
}

/** The signed-in administrator and all of their assigned roles. */
export async function getCurrentAdmin(): Promise<CurrentAdmin> {
  if (USE_MOCKS) return delay(mockCurrentAdmin(), 0);
  const profile = await http<BackendProfile>(endpoints.me);
  const roles = mapBackendRoles(profile.role, profile.roles);
  if (roles.length === 0) {
    throw new ApiError("This account does not have administrator privileges.", 403);
  }
  return {
    id: profile.id,
    name: profile.fullName,
    email: profile.email ?? "",
    role: roles[0],
    roles,
  };
}

export async function signInAdmin(input: {
  email: string;
  pin?: string;
  password?: string;
}): Promise<{ accessToken: string; refreshToken: string | null; admin: CurrentAdmin }> {
  const payload: Record<string, string> = {
    email: input.email.trim().toLowerCase(),
    deviceFingerprint: "savant-ops-web-console",
  };
  if (input.pin) payload.pin = input.pin.trim();
  if (input.password) payload.password = input.password;

  const res = await http<BackendSignInResult>(endpoints.signIn, {
    method: "POST",
    body: payload,
  });

  if (res.status !== "AUTHENTICATED" || !res.accessToken || !res.user) {
    throw new ApiError(
      res.status === "OTP_REQUIRED"
        ? "This device requires OTP verification. Sign in with PIN or verify this device first."
        : "Sign-in did not complete. Please check your credentials.",
      401,
    );
  }

  const roles = mapBackendRoles(res.user.role, res.user.roles);
  if (roles.length === 0) {
    throw new ApiError("This account is not an administrator account.", 403);
  }

  return {
    accessToken: res.accessToken,
    refreshToken: res.refreshToken ?? null,
    admin: {
      id: res.user.id,
      name: res.user.fullName,
      email: res.user.email ?? input.email.trim(),
      role: roles[0],
      roles,
    },
  };
}

export async function refreshAdminToken(
  refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string | null } | null> {
  try {
    const res = await http<{ accessToken?: string; refreshToken?: string }>("/auth/refresh", {
      method: "POST",
      body: {
        refreshToken,
        deviceFingerprint: "savant-ops-web-console",
      },
    });
    if (!res.accessToken) return null;
    return { accessToken: res.accessToken, refreshToken: res.refreshToken ?? refreshToken };
  } catch {
    return null;
  }
}
