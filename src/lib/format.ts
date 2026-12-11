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
