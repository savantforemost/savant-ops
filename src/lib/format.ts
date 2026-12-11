const numberFmt = new Intl.NumberFormat("en-NG");
const dayMonthYear = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export const formatNumber = (n: number) => numberFmt.format(n);

/** "27 Nov 2026" */
export const formatDate = (iso: string) => dayMonthYear.format(new Date(iso));

/** "21 Nov" for the first tick, then "22", "23"… as in the Figma charts. */
export function formatDayTick(iso: string, index: number) {
  const d = new Date(iso);
  return index === 0 ? `${d.getUTCDate()} ${d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}` : String(d.getUTCDate());
}

/** "21–27 November 2026" */
export function formatPeriod(from: string, to: string) {
  const a = new Date(from);
  const b = new Date(to);
  if (a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()) {
    return `${a.getUTCDate()}–${b.getUTCDate()} ${monthYear.format(b)}`;
  }
  return `${formatDate(from)} – ${formatDate(to)}`;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/* Times are shown in the marketplace's local time zone. */
const TIME_ZONE = "Africa/Lagos";
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: TIME_ZONE });
const dayMonthYearTz = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });
const clock = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hourCycle: "h23", timeZone: TIME_ZONE });
const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });

/** "27 Nov · 14:22" */
export const formatDateTime = (iso: string) => `${dayMonth.format(new Date(iso))} · ${clock.format(new Date(iso))}`;

/** "27 Nov 2026 · 14:22" */
export const formatDateTimeLong = (iso: string) =>
  `${dayMonthYearTz.format(new Date(iso))} · ${clock.format(new Date(iso))}`;

/** "Just now" within five minutes, otherwise "27 Nov · 14:22". */
export function formatLastActive(iso: string | null, now = Date.now()) {
  if (!iso) return "—";
  return now - new Date(iso).getTime() < 5 * 60_000 ? "Just now" : formatDateTime(iso);
}

/** "₦18,500" (whole naira, as in the admin tables) */
export const formatNaira = (amount: number) => naira.format(amount);

export const formatPercent = (n: number) => `${n}%`;
