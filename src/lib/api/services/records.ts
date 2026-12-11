import { endpoints } from "../config";
import { db } from "../mock/db";
import { inList, matches } from "../mock/utils";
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
  Service,
  SupportCase,
  Transaction,
} from "../types";
import { resource } from "./resource";

export const identityChecks = resource<IdentityCheck, ListIdentityChecksParams>({
  label: "Identity check",
  listPath: endpoints.identityChecks,
  itemPath: endpoints.identityCheck,
  rows: () => db.identityChecks,
  filter: (c, p) =>
    inList(p.result, c.result) &&
    inList(p.method, c.method) &&
    inList(p.providerStatus, c.providerStatus) &&
    matches(p.search, c.subjectName, c.id),
});

export const jobs = resource<Job, ListJobsParams>({
  label: "Job",
  listPath: endpoints.jobs,
  itemPath: endpoints.job,
  rows: () => db.jobs,
  filter: (j, p) =>
    inList(p.status, j.status) &&
    inList(p.bookingType, j.bookingType) &&
    inList(p.service, j.service) &&
    matches(p.search, j.id, j.service, j.clientName, j.targetProfessional),
});

export const services = resource<Service, ListServicesParams>({
  label: "Service",
  listPath: endpoints.services,
  itemPath: endpoints.service,
  rows: () => db.services,
  filter: (s, p) => inList(p.status, s.status) && inList(p.category, s.category) && matches(p.search, s.name, s.category),
});

export const transactions = resource<Transaction, ListTransactionsParams>({
  label: "Transaction",
  listPath: endpoints.transactions,
  itemPath: endpoints.transaction,
  rows: () => db.transactions,
  filter: (t, p) => inList(p.status, t.status) && inList(p.type, t.type) && matches(p.search, t.id, t.jobId),
});

export const disputes = resource<Dispute, ListCasesParams>({
  label: "Dispute",
  listPath: endpoints.disputes,
  itemPath: endpoints.dispute,
  rows: () => db.disputes,
  filter: (d, p) => inList(p.status, d.status) && matches(p.search, d.id, d.jobId, d.issue, d.clientName, d.professionalName),
});

export const supportCases = resource<SupportCase, ListCasesParams>({
  label: "Support case",
  listPath: endpoints.supportCases,
  itemPath: endpoints.supportCase,
  rows: () => db.supportCases,
  filter: (c, p) => inList(p.status, c.status) && matches(p.search, c.id, c.requesterName, c.issue),
});

export const auditEvents = resource<AuditEvent, ListAuditParams>({
  label: "Audit event",
  listPath: endpoints.auditEvents,
  itemPath: endpoints.auditEvent,
  rows: () => db.auditEvents,
  filter: (e, p) =>
    inList(p.category, e.category) &&
    inList(p.result, e.result) &&
    matches(p.search, e.event, e.actor.name, e.target.id, e.target.label),
});
