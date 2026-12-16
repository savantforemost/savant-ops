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

/* Times are shown in the admin's local browser timezone. */
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const dayMonthYearTz = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const clock = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hourCycle: "h23" });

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

const moneyFormatters = new Map<string, Intl.NumberFormat>();

/** Multi-currency formatter (NGN, GHS, KES, RWF, ZAR, USD, GBP, etc.). */
export function formatMoney(amount: number, currency = "NGN"): string {
  const code = (currency || "NGN").toUpperCase();
  let fmt = moneyFormatters.get(code);
  if (!fmt) {
    try {
      fmt = new Intl.NumberFormat("en", {
        style: "currency",
        currency: code,
        maximumFractionDigits: code === "RWF" ? 0 : 2,
      });
      moneyFormatters.set(code, fmt);
    } catch {
      return `${code} ${amount.toLocaleString()}`;
    }
  }
  return fmt.format(amount);
}

/** Backwards-compatible alias — prefer formatMoney(amount, currency). */
export const formatNaira = (amount: number, currency = "NGN") => formatMoney(amount, currency);

export const formatPercent = (n: number) => `${n}%`;
