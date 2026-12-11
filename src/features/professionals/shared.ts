import type { Professional } from "@/lib/api";

export const checklistDone = (p: Professional) => Object.values(p.checklist).filter(Boolean).length;
export const checklistTotal = (p: Professional) => Object.values(p.checklist).length;
export const readiness = (p: Professional) => `${checklistDone(p)} of ${checklistTotal(p)} complete`;
export const serviceArea = (p: Professional) => `${p.area}, ${p.city}`;

/** Only VERIFIED, ID Checked professionals can be certified. */
export const canBeCertified = (p: Professional) => p.status === "verified" && p.tier === "id_checked";
