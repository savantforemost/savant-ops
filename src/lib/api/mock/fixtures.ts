import type { Overview, User } from "../types";

/*
 * Illustrative records copied from the Figma admin dashboard.
 * They are design examples, not real user data.
 */

const week = ["2026-11-21", "2026-11-22", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27"];
const series = (values: number[]) => values.map((value, i) => ({ date: week[i], value }));

export const overviewFixture: Overview = {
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

export const usersFixture: User[] = [
  { id: "USR-00382", name: "Ngozi Okafor", contact: "•••4021", status: "verified", location: "Enugu", joinedAt: "2026-11-27" },
  { id: "USR-00383", name: "Musa Abdullahi", contact: "•••4022", status: "verified", location: "Kano", joinedAt: "2026-11-26" },
  { id: "USR-00384", name: "Chidi Okeke", contact: "•••4023", status: "verified", location: "Lagos", joinedAt: "2026-11-25" },
  { id: "USR-00385", name: "Amina Bello", contact: "•••4024", status: "verified", location: "Abuja", joinedAt: "2026-11-24" },
  { id: "USR-00386", name: "Tobi Adeyemi", contact: "•••4025", status: "active", location: "Enugu", joinedAt: "2026-11-23" },
  { id: "USR-00387", name: "Ada Nwosu", contact: "•••4026", status: "pending", location: "Kano", joinedAt: "2026-11-22" },
  { id: "USR-00388", name: "Emeka Obi", contact: "•••4027", status: "suspended", location: "Lagos", joinedAt: "2026-11-21" },
  { id: "USR-00389", name: "Fatima Yusuf", contact: "•••4028", status: "verified", location: "Abuja", joinedAt: "2026-11-20" },
];
