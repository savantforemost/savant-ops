import type { ChartSeries } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDayTick } from "@/lib/format";

/** Maps a series key to its token-based stroke and fill classes. */
export type SeriesColors = Record<string, { stroke: string; fill: string }>;

const W = 493;
const H = 154;
const PLOT = { left: 28, right: 487, top: 8, bottom: 120 };

/**
 * Simple multi-series line chart matching the Figma analytics cards:
 * dotted gridlines, 5 y ticks, one x tick per point.
 */
export function LineChart({ series, colors, max }: { series: ChartSeries[]; colors: SeriesColors; max: number }) {
  const n = series[0]?.points.length ?? 0;
  const x = (i: number) => PLOT.left + (n <= 1 ? 0 : (i * (PLOT.right - PLOT.left)) / (n - 1));
  const y = (v: number) => PLOT.bottom - (v / max) * (PLOT.bottom - PLOT.top);
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);

  return (
    <div className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={series.map((s) => s.label).join(" and ")}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PLOT.left} x2={PLOT.right} y1={y(t)} y2={y(t)} className="stroke-chart-grid" strokeDasharray="2 3" />
            <text x={0} y={y(t) + 4} className="fill-fg-muted text-overline">
              {Math.round(t)}
            </text>
          </g>
        ))}
        {series[0]?.points.map((p, i) => (
          <text key={p.date} x={x(i)} y={H - 6} textAnchor="middle" className="fill-fg-muted text-overline">
            {formatDayTick(p.date, i)}
          </text>
        ))}
        {series.map((s) => (
          <polyline
            key={s.key}
            fill="none"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            className={colors[s.key]?.stroke}
            points={s.points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")}
          />
        ))}
      </svg>
      <Legend items={series.map((s) => ({ key: s.key, label: s.label }))} colors={colors} />
    </div>
  );
}

export function Legend({ items, colors }: { items: { key: string; label: string }[]; colors: SeriesColors }) {
  return (
    <ul className="flex items-center gap-4.5">
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-1.5 text-caption text-fg-muted">
          <span className={cn("size-2 rounded-pill", colors[item.key]?.fill)} aria-hidden />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
