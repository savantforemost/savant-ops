import type { BreakdownSlice } from "@/lib/api";
import type { SeriesColors } from "./line-chart";

const SIZE = 150;
const STROKE = 22;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

export function DonutChart({ slices, colors, centerLabel }: { slices: BreakdownSlice[]; colors: SeriesColors; centerLabel: string }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const arcs = slices.reduce<{ slice: BreakdownSlice; length: number; offset: number }[]>((acc, slice) => {
    const prev = acc.at(-1);
    const offset = prev ? prev.offset + prev.length : 0;
    acc.push({ slice, length: total ? (slice.value / total) * C : 0, offset });
    return acc;
  }, []);

  return (
    <div className="relative size-37.5 shrink-0">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-90" aria-hidden>
        {/* Track, visible when there is nothing to show yet. */}
        <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" strokeWidth={STROKE} className="stroke-border" />
        {arcs.map(({ slice, length, offset }) => (
          <circle
            key={slice.key}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            strokeWidth={STROKE}
            strokeDasharray={`${length} ${C - length}`}
            strokeDashoffset={-offset}
            className={colors[slice.key]?.stroke}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-donut font-medium text-fg">{total}</span>
        <span className="text-caption text-fg-muted">{centerLabel}</span>
      </div>
    </div>
  );
}
