"use client";

import { useState } from "react";
import type { ChartSeries } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDayTick } from "@/lib/format";
import { niceMax } from "./scale";

/** Maps a series key to its token-based stroke and fill classes. */
export type SeriesColors = Record<string, { stroke: string; fill: string }>;

const W = 493;
const H = 154;
const PLOT = { left: 38, right: 482, top: 8, bottom: 120 };
const TICKS = 4;

const dayLabel = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Multi-series line chart in the style of the Figma analytics cards
 * (dotted gridlines, five y ticks, one x tick per point). The y axis scales
 * to the data; hovering shows the values for that day.
 */
export function LineChart({ series, colors }: { series: ChartSeries[]; colors: SeriesColors }) {
  const [active, setActive] = useState<number | null>(null);
  const points = series[0]?.points ?? [];
  const n = points.length;
  const peak = Math.max(0, ...series.flatMap((s) => s.points.map((p) => p.value)));
  const max = niceMax(peak, TICKS);
  const empty = n === 0 || peak === 0;

  const x = (i: number) => PLOT.left + (n <= 1 ? (PLOT.right - PLOT.left) / 2 : (i * (PLOT.right - PLOT.left)) / (n - 1));
  const y = (v: number) => PLOT.bottom - (v / max) * (PLOT.bottom - PLOT.top);
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => (max / TICKS) * i);
  const summary = series.map((s) => `${s.label} ${s.points.reduce((a, p) => a + p.value, 0)}`).join(", ");

  const onMove = (e: React.PointerEvent<SVGSVGElement> | React.MouseEvent<SVGSVGElement>) => {
    if (n === 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = n <= 1 ? 0 : Math.round(((px - PLOT.left) / (PLOT.right - PLOT.left)) * (n - 1));
    setActive(Math.min(n - 1, Math.max(0, i)));
  };

  const ratio = active !== null && n > 1 ? active / (n - 1) : 0.5;
  const tooltipStyle =
    ratio <= 0.25 ? { left: 0 } : ratio >= 0.75 ? { right: 0 } : { left: `${active !== null ? (x(active) / W) * 100 : 50}%` };
  const tooltipAlign = ratio > 0.25 && ratio < 0.75 ? "-translate-x-1/2" : "";

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full touch-pan-y"
          role="img"
          aria-label={empty ? "No activity in this period" : `Totals for the period: ${summary}`}
          onPointerDown={onMove}
          onPointerMove={onMove}
          onClick={onMove}
          onPointerLeave={() => setActive(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PLOT.left} x2={PLOT.right} y1={y(t)} y2={y(t)} className="stroke-chart-grid" strokeDasharray="2 3" />
              <text x={0} y={y(t) + 4} className="fill-fg-muted text-caption sm:text-overline">
                {Number.isInteger(t) ? t : t.toFixed(1)}
              </text>
            </g>
          ))}
          {points.map((p, i) => (
            <text key={p.date} x={x(i)} y={H - 6} textAnchor="middle" className="fill-fg-muted text-caption sm:text-overline">
              {formatDayTick(p.date, i)}
            </text>
          ))}
          {active !== null && <line x1={x(active)} x2={x(active)} y1={PLOT.top} y2={PLOT.bottom} className="stroke-border-strong" />}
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
          {active !== null &&
            series.map((s) => (
              <circle key={s.key} cx={x(active)} cy={y(s.points[active]?.value ?? 0)} r={3.5} className={cn("fill-white", colors[s.key]?.stroke)} strokeWidth={2} />
            ))}
        </svg>

        {empty && (
          <p className="pointer-events-none absolute inset-x-0 top-[38%] text-center text-caption text-fg-muted">No activity in this period yet</p>
        )}

        {active !== null && points[active] && (
          <div
            role="status"
            className={cn("pointer-events-none absolute top-0 z-10 min-w-30 max-w-full rounded-card bg-tooltip px-2.5 py-2 text-caption text-white", tooltipAlign)}
            style={tooltipStyle}
          >
            <p className="mb-1 text-white/70">{dayLabel.format(new Date(points[active].date))}</p>
            {series.map((s) => (
              <p key={s.key} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5">
                  <span className={cn("size-2 rounded-pill", colors[s.key]?.fill)} aria-hidden />
                  {s.label}
                </span>
                <span className="font-medium">{s.points[active]?.value ?? 0}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      <Legend items={series.map((s) => ({ key: s.key, label: s.label }))} colors={colors} />
    </div>
  );
}

export function Legend({ items, colors }: { items: { key: string; label: string }[]; colors: SeriesColors }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4.5 gap-y-1.5">
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-1.5 text-caption text-fg-muted">
          <span className={cn("size-2 rounded-pill", colors[item.key]?.fill)} aria-hidden />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
