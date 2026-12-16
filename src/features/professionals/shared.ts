import type { Professional } from "@/lib/api";

export const checklistDone = (p: Professional) => Object.values(p.checklist).filter(Boolean).length;
export const checklistTotal = (p: Professional) => Object.values(p.checklist).length;
export const readiness = (p: Professional) => `${checklistDone(p)} of ${checklistTotal(p)} complete`;
export const serviceArea = (p: Professional) => {
  const parts = [p.area, p.city].filter((v) => v && v !== "—");
  const unique = parts.filter((v, idx) => parts.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === idx);
  return unique.length > 0 ? unique.join(", ") : "—";
};

/** Only VERIFIED, ID Checked professionals can be certified. */
export const canBeCertified = (p: Professional) => p.status === "verified" && p.tier === "id_checked";
