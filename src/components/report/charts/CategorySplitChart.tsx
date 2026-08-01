// src/components/report/charts/CategorySplitChart.tsx
import React from "react";

const SERIES = "#2a78d6";

interface Props {
  data: { label: string; value: number }[];
  /** Suffix appended to each direct label, e.g. "campers". */
  unit?: string;
}

/**
 * Horizontal bars for a single measure across named groups. Horizontal beats a
 * donut here: long category names stay readable and the bars sort cleanly.
 * One series, so colour carries no meaning - every bar is directly labelled.
 */
export const CategorySplitChart: React.FC<Props> = ({ data, unit }) => {
  if (!data.length) return null;

  const rows = data.slice(0, 8);
  const max = Math.max(...rows.map((row) => row.value), 1);

  const rowHeight = 30;
  const barHeight = 14;
  const labelWidth = 168;
  const valueWidth = 62;
  const width = 720;
  const plotWidth = width - labelWidth - valueWidth;
  const height = rows.length * rowHeight + 4;

  return (
    <figure className="report-figure">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="report-chart"
        role="img"
        aria-label={rows.map((row) => `${row.label}: ${row.value}`).join("; ")}
      >
        {rows.map((row, i) => {
          const y = i * rowHeight + 4;
          const barWidth = Math.max((row.value / max) * plotWidth, row.value > 0 ? 3 : 0);
          return (
            <g key={row.label}>
              <text
                x={labelWidth - 12}
                y={y + barHeight - 1}
                textAnchor="end"
                className="report-chart__label"
              >
                {row.label.length > 26 ? `${row.label.slice(0, 25)}…` : row.label}
              </text>
              <rect
                x={labelWidth}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={4}
                fill={SERIES}
              />
              <text
                x={labelWidth + barWidth + 8}
                y={y + barHeight - 1}
                className="report-chart__value"
              >
                {row.value}
                {unit ? ` ${unit}` : ""}
              </text>
              <title>{`${row.label}: ${row.value}${unit ? ` ${unit}` : ""}`}</title>
            </g>
          );
        })}
      </svg>
    </figure>
  );
};
