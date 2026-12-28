import React, { useState } from 'react';

export interface BarDatum {
  label: string;
  value: number;
  secondaryValue?: number;
  tooltip?: string;
}

export function SimpleBarChart({
  title,
  unit,
  data,
  primaryLabel = 'Consumption',
  secondaryLabel,
  height = 220,
}: {
  title: string;
  unit: string;
  data: BarDatum[];
  primaryLabel?: string;
  secondaryLabel?: string;
  height?: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    0.001,
    ...data.map((d) => Math.max(d.value, d.secondaryValue ?? 0))
  );

  const width = 640;
  const padLeft = 48;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 36;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const groupW = data.length > 0 ? plotW / data.length : plotW;
  const barW = secondaryLabel ? Math.min(22, groupW * 0.34) : Math.min(34, groupW * 0.56);

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-xs font-medium text-slate-700">{title}</span>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-teal-700 inline-block" aria-hidden="true" />
            {primaryLabel} ({unit})
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" aria-hidden="true" />
              {secondaryLabel} ({unit})
            </span>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[360px]"
          role="img"
          aria-label={`${title} bar chart measured in ${unit}`}
        >
          {ticks.map((t) => {
            const y = padTop + plotH - t * plotH;
            const labelVal = (maxVal * t).toFixed(maxVal >= 10 ? 0 : maxVal >= 1 ? 1 : 2);
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--color-slate-200)"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono"
                  fontSize={11}
                >
                  {labelVal}
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const centerX = padLeft + idx * groupW + groupW / 2;
            const h1 = (d.value / maxVal) * plotH;
            const y1 = padTop + plotH - h1;
            const x1 = secondaryLabel ? centerX - barW - 2 : centerX - barW / 2;

            const h2 = d.secondaryValue !== undefined ? (d.secondaryValue / maxVal) * plotH : 0;
            const y2 = padTop + plotH - h2;
            const x2 = centerX + 2;

            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={`${d.label}-${idx}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                tabIndex={0}
                className="outline-none"
              >
                <rect
                  x={padLeft + idx * groupW + 2}
                  y={padTop}
                  width={Math.max(4, groupW - 4)}
                  height={plotH}
                  fill={isHovered ? 'var(--color-slate-100)' : 'transparent'}
                />
                <rect
                  x={x1}
                  y={y1}
                  width={barW}
                  height={Math.max(2, h1)}
                  rx={2}
                  fill={isHovered ? 'var(--color-teal-800)' : 'var(--color-teal-700)'}
                >
                  <title>
                    {d.label}: {d.value.toFixed(2)} {unit}
                    {d.tooltip ? ` (${d.tooltip})` : ''}
                  </title>
                </rect>
                {secondaryLabel && d.secondaryValue !== undefined && (
                  <rect
                    x={x2}
                    y={y2}
                    width={barW}
                    height={Math.max(d.secondaryValue > 0 ? 2 : 0, h2)}
                    rx={2}
                    fill={isHovered ? 'var(--color-amber-700)' : 'var(--color-amber-500)'}
                  >
                    <title>
                      {d.label} ({secondaryLabel}): {d.secondaryValue.toFixed(2)} {unit}
                    </title>
                  </rect>
                )}
                <text
                  x={centerX}
                  y={height - 14}
                  textAnchor="middle"
                  className="fill-slate-600"
                  fontSize={11}
                >
                  {d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mt-1.5 text-xs text-slate-600 font-mono tabular-nums flex flex-wrap gap-x-4 gap-y-1">
          <span className="font-sans font-medium text-slate-800">{data[hoveredIdx].label}</span>
          <span>
            {primaryLabel}: {data[hoveredIdx].value.toFixed(2)} {unit}
          </span>
          {secondaryLabel && data[hoveredIdx].secondaryValue !== undefined && (
            <span>
              {secondaryLabel}: {data[hoveredIdx].secondaryValue!.toFixed(2)} {unit}
            </span>
          )}
          {data[hoveredIdx].tooltip && <span className="font-sans text-slate-500">{data[hoveredIdx].tooltip}</span>}
        </div>
      )}
    </div>
  );
}

export function HorizontalShareList({
  items,
  unit,
  formatValue,
}: {
  items: { label: string; sublabel?: string; value: number; secondaryText?: string }[];
  unit: string;
  formatValue?: (val: number) => string;
}) {
  const maxVal = Math.max(0.01, ...items.map((i) => i.value));
  const total = items.reduce((acc, i) => acc + i.value, 0) || 1;

  if (items.length === 0) {
    return <p className="text-sm text-slate-500 py-4">No breakdown data available for this selection.</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const pctWidth = item.value > 0 ? Math.max(2, (item.value / maxVal) * 100) : 0;
        const share = ((item.value / total) * 100).toFixed(0);
        return (
          <li key={item.label} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <div className="min-w-0 truncate">
                <span className="font-medium text-slate-800">{item.label}</span>
                {item.sublabel && <span className="text-slate-500"> · {item.sublabel}</span>}
              </div>
              <div className="font-mono tabular-nums text-slate-700 shrink-0">
                {formatValue ? formatValue(item.value) : `${item.value.toFixed(2)} ${unit}`}
                <span className="text-slate-400"> · {share}%</span>
                {item.secondaryText && <span className="text-slate-500"> · {item.secondaryText}</span>}
              </div>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-xs overflow-hidden">
              <div
                className="h-full bg-teal-700 rounded-xs"
                style={{ width: `${pctWidth}%` }}
                aria-hidden="true"
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function BatteryGauge({
  socPct,
  health,
  capacityKwh,
  mode,
}: {
  socPct: number;
  health: string;
  capacityKwh: number;
  mode: string;
}) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, socPct));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-6">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" role="img" aria-label={`Battery state of charge ${clamped}%`}>
          <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--color-slate-200)" strokeWidth="12" />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={clamped < 25 ? 'var(--color-amber-500)' : 'var(--color-teal-700)'}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">{clamped}%</span>
          <span className="text-xs text-slate-500">SoC</span>
        </div>
      </div>
      <dl className="space-y-2 text-xs">
        <div>
          <dt className="text-slate-500">Energy Stored</dt>
          <dd className="font-mono tabular-nums text-sm font-semibold text-slate-900">
            {((capacityKwh * clamped) / 100).toFixed(1)} / {capacityKwh.toFixed(1)} kWh
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Operating Mode</dt>
          <dd className="font-medium text-slate-800">{mode}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Battery Health</dt>
          <dd className="font-mono tabular-nums font-medium text-emerald-700">{health}</dd>
        </div>
      </dl>
    </div>
  );
}
