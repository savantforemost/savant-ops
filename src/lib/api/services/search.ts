import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { db } from "../mock/db";
import { mockCurrentAdmin } from "../mock/session";
import { delay, matches } from "../mock/utils";
import type { SearchResult } from "../types";

const PER_TYPE = 4;

interface BackendSearchResponse {
  query: string;
  users: Array<{ id: string; fullName: string; email: string | null; role: string }>;
  pros: Array<{ id: string; businessName: string; status: string; country: string | null }>;
  jobs: Array<{ id: string; jobCode: string; title: string; status: string }>;
  transactions: Array<{ id: string; jobId: string; status: string; providerReference: string | null }>;
}

/** Search records by name or ID across the admin. */
export async function search(q: string, limit = 12): Promise<SearchResult[]> {
  const query = q.trim();
  if (!query) return [];
  if (USE_MOCKS) return delay(mockSearch(query).slice(0, limit), 150);

  const perType = Math.max(2, Math.min(10, Math.ceil(limit / 4)));
  const res = await http<BackendSearchResponse>(endpoints.search, {
    query: { q: query, limit: perType },
  });

  const out: SearchResult[] = [
    ...res.users.map((u) => ({
      type: "user" as const,
      id: u.id,
      title: u.fullName,
      subtitle: [u.email, u.role].filter(Boolean).join(" · "),
    })),
    ...res.pros.map((p) => ({
      type: "professional" as const,
      id: p.id,
      title: p.businessName,
      subtitle: [p.status, p.country].filter(Boolean).join(" · "),
    })),
    ...res.jobs.map((j) => ({
      type: "job" as const,
      id: j.id,
      title: j.jobCode,
      subtitle: `${j.title} · ${j.status}`,
    })),
    ...res.transactions.map((t) => ({
      type: "transaction" as const,
      id: t.id,
      title: t.providerReference ?? t.id,
      subtitle: `Job ${t.jobId} · ${t.status}`,
    })),
  ];

  return out.slice(0, limit);
}

function mockSearch(q: string): SearchResult[] {
  const pick = <T>(rows: T[], fields: (r: T) => (string | null)[], toResult: (r: T) => SearchResult) =>
    rows.filter((r) => matches(q, ...fields(r))).slice(0, PER_TYPE).map(toResult);

  const users = pick(
    db.users,
    (u) => [u.name, u.id, u.email],
    (u) => ({ type: "user", id: u.id, title: u.name, subtitle: [u.id, u.location].filter(Boolean).join(" · ") }),
  );
  if (mockCurrentAdmin().role === "support_agent") return users;

  return [
    ...users,
    ...pick(db.professionals, (p) => [p.name, p.id, p.service], (p) => ({ type: "professional", id: p.id, title: p.name, subtitle: `${p.id} · ${p.service}` })),
    ...pick(db.jobs, (j) => [j.id, j.service, j.clientName], (j) => ({ type: "job", id: j.id, title: j.id, subtitle: `${j.service} · ${j.clientName}` })),
    ...pick(db.identityChecks, (c) => [c.id, c.subjectName], (c) => ({ type: "identity_check", id: c.id, title: c.id, subtitle: `${c.subjectName} · ${c.method}` })),
    ...pick(db.services, (s) => [s.name], (s) => ({ type: "service", id: s.id, title: s.name, subtitle: s.category })),
    ...pick(db.transactions, (t) => [t.id, t.jobId], (t) => ({ type: "transaction", id: t.id, title: t.id, subtitle: `Job ${t.jobId}` })),
    ...pick(db.disputes, (d) => [d.id, d.jobId, d.issue], (d) => ({ type: "dispute", id: d.id, title: d.id, subtitle: d.issue })),
    ...pick(db.supportCases, (c) => [c.id, c.requesterName, c.issue], (c) => ({ type: "support_case", id: c.id, title: c.id, subtitle: `${c.issue} · ${c.requesterName}` })),
  ];
}
