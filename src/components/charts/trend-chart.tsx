"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type TrendSeries = {
  key: string;
  label: string;
  /** CSS colour, e.g. "var(--chart-1)". Fixed per entity, never by rank. */
  color: string;
  values: (number | null)[];
  /** Human-readable value for tooltips and the table view. */
  display: (string | null)[];
};

type Props = {
  kind: "line" | "bar";
  /** Accessible name, also the table caption. */
  title: string;
  /** Column header for the category axis in the table view. */
  xHeader: string;
  /** Full label per point (tooltip and table rows). */
  points: string[];
  /** Short axis label per point; empty strings are skipped. */
  xLabels: string[];
  series: TrendSeries[];
  yMin: number;
  yMax: number;
  yTicks: { value: number; label: string }[];
  emptyText?: string;
  height?: number;
};

const PAD = { top: 12, right: 12, bottom: 26, left: 64 };

/**
 * Small SVG trend chart: thin marks, one y-axis, a legend for 2+ series, a
 * hover/keyboard tooltip and a table view so values are never colour-only.
 */
export function TrendChart({ kind, title, xHeader, points, xLabels, series, yMin, yMax, yTicks, height = 200 }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const tableId = useId();

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = points.length;
  const innerW = width - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const step = n > 0 ? innerW / n : innerW;
  const x = (i: number) => PAD.left + step * i + step / 2;
  const y = (v: number) => PAD.top + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH;
  const baseline = y(yMin);

  const groupCount = series.length;
  const barW = Math.max(3, Math.min(12, (step * 0.7) / groupCount - 2));

  function onKeyDown(e: React.KeyboardEvent) {
    if (n === 0) return;
    if (e.key === "ArrowRight") setActive((a) => Math.min(n - 1, (a ?? -1) + 1));
    else if (e.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? n) - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(n - 1);
    else if (e.key === "Escape") setActive(null);
    else return;
    e.preventDefault();
  }

  const tooltipLeft = active === null ? 0 : Math.min(Math.max(x(active), 80), width - 80);

  return (
    <figure className="space-y-3">
      {series.length >= 2 ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-muted-foreground" aria-label="Legend">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span
                className={cn("inline-block", kind === "line" ? "h-0.5 w-4 rounded-full" : "size-2.5 rounded-sm")}
                style={{ background: s.color }}
                aria-hidden="true"
              />
              {s.label}
            </li>
          ))}
        </ul>
      ) : null}
      <div ref={wrapRef} className="relative">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`${title}. Use the left and right arrow keys to read values, or open the table view.`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
          className="block max-w-full overflow-visible rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {yTicks.map((t) => (
            <g key={t.value}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(t.value)}
                y2={y(t.value)}
                className="stroke-border"
                strokeDasharray={t.value === yMin ? undefined : "2 4"}
              />
              <text
                x={PAD.left - 8}
                y={y(t.value)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-muted-foreground text-[11px]"
              >
                {t.label}
              </text>
            </g>
          ))}
          {xLabels.map((label, i) =>
            label ? (
              <text
                key={i}
                x={x(i)}
                y={height - 6}
                textAnchor="middle"
                className={cn("fill-muted-foreground text-[11px]", active === i && "fill-foreground font-bold")}
              >
                {label}
              </text>
            ) : null,
          )}
          {active !== null ? (
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={baseline} className="stroke-foreground/25" />
          ) : null}

          {kind === "bar"
            ? series.map((s, si) =>
                s.values.map((v, i) => {
                  if (v === null || v <= yMin) return null;
                  const cx = x(i) + (si - (groupCount - 1) / 2) * (barW + 2);
                  const top = y(v);
                  const h = baseline - top;
                  const r = Math.min(4, barW / 2, h);
                  const left = cx - barW / 2;
                  // Rounded data-end, square at the baseline.
                  const d = `M${left},${baseline} V${top + r} Q${left},${top} ${left + r},${top} H${left + barW - r} Q${left + barW},${top} ${left + barW},${top + r} V${baseline} Z`;
                  return (
                    <path
                      key={`${s.key}-${i}`}
                      d={d}
                      fill={s.color}
                      opacity={active === null || active === i ? 1 : 0.45}
                    />
                  );
                }),
              )
            : series.map((s) => {
                const segments: string[][] = [];
                let current: string[] = [];
                s.values.forEach((v, i) => {
                  if (v === null) {
                    if (current.length) segments.push(current);
                    current = [];
                  } else current.push(`${x(i)},${y(v)}`);
                });
                if (current.length) segments.push(current);
                return (
                  <g key={s.key}>
                    {segments.map((seg, k) =>
                      seg.length > 1 ? (
                        <polyline
                          key={k}
                          points={seg.join(" ")}
                          fill="none"
                          stroke={s.color}
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ) : null,
                    )}
                    {s.values.map((v, i) =>
                      v === null || (n > 31 && active !== i) ? null : (
                        <circle
                          key={i}
                          cx={x(i)}
                          cy={y(v)}
                          r={active === i ? 5 : 4}
                          fill={s.color}
                          className="stroke-card"
                          strokeWidth={2}
                        />
                      ),
                    )}
                  </g>
                );
              })}

          {points.map((_, i) => (
            <rect
              key={i}
              x={PAD.left + step * i}
              y={PAD.top}
              width={step}
              height={innerH}
              fill="transparent"
              onPointerEnter={() => setActive(i)}
              onPointerDown={() => setActive(i)}
            />
          ))}
        </svg>
        {active !== null ? (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 min-w-36 -translate-x-1/2 rounded-xl border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lift"
            style={{ left: tooltipLeft }}
          >
            <p className="mb-1 font-bold">{points[active]}</p>
            <ul className="space-y-0.5">
              {series.map((s) => (
                <li key={s.key} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                    {s.label}
                  </span>
                  <span className="font-semibold">{s.display[active] ?? "—"}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      <button
        type="button"
        className="text-xs font-semibold text-primary hover:underline"
        aria-expanded={showTable}
        aria-controls={tableId}
        onClick={() => setShowTable((v) => !v)}
      >
        {showTable ? "Hide table" : "Show as table"}
      </button>
      <div id={tableId} className={cn(!showTable && "sr-only", showTable && "overflow-x-auto")}>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th scope="col" className="py-1.5 pr-3 font-semibold">
                {xHeader}
              </th>
              {series.map((s) => (
                <th key={s.key} scope="col" className="py-1.5 pr-3 font-semibold">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {points.map((p, i) => (
              <tr key={i} className="border-b border-border/60">
                <th scope="row" className="py-1.5 pr-3 font-normal">
                  {p}
                </th>
                {series.map((s) => (
                  <td key={s.key} className="py-1.5 pr-3">
                    {s.display[i] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
