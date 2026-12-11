/** Rounds a maximum up to a tidy axis limit divisible into `steps` ticks (4 → 0, 1, 2, 3, 4…). */
export function niceMax(value: number, steps = 4) {
  if (value <= 0) return steps;
  const raw = value / steps;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw;
  return Math.ceil(step) * steps;
}
