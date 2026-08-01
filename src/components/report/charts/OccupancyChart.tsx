// src/components/report/charts/OccupancyChart.tsx
import React from "react";

const FILL = "#2a78d6";
const TRACK = "#e1e0d9";

interface Props {
  data: { label: string; beds: number; allocated: number }[];
}

/**
 * Beds used against beds available, per hostel.
 *
 * Drawn as a bullet bar - allocated beds filling a capacity track - rather than
 * two grouped series. The part-of-whole relationship is the point, and it needs
 * only one hue, so nothing depends on telling two colours apart in print.
 */
export const OccupancyChart: React.FC<Props> = ({ data }) => {
  if (!data.length) return null;

  const rows = data.slice(0, 10);
  const maxBeds = Math.max(...rows.map((row) => row.beds), 1);

  const rowHeight = 32;
  const barHeight = 16;
  const labelWidth = 168;
  const valueWidth = 96;
  const width = 720;
  const plotWidth = width - labelWidth - valueWidth;
  const height = rows.length * rowHeight + 4;

  return (
    <figure className="report-figure">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="report-chart"
        role="img"
        aria-label={rows
          .map((row) => `${row.label}: ${row.allocated} of ${row.beds} beds used`)
          .join("; ")}
      >
        {rows.map((row, i) => {
          const y = i * rowHeight + 4;
          const trackWidth = (row.beds / maxBeds) * plotWidth;
          const fillWidth =
            row.beds > 0
              ? Math.min((row.allocated / maxBeds) * plotWidth, trackWidth)
              : 0;
          const rate = row.beds > 0 ? (row.allocated / row.beds) * 100 : 0;

          return (
            <g key={row.label}>
              <text
                x={labelWidth - 12}
                y={y + barHeight - 2}
                textAnchor="end"
                className="report-chart__label"
              >
                {row.label.length > 26 ? `${row.label.slice(0, 25)}…` : row.label}
              </text>
              <rect
                x={labelWidth}
                y={y}
                width={trackWidth}
                height={barHeight}
                rx={4}
                fill={TRACK}
              />
              {fillWidth > 0 && (
                <rect
                  x={labelWidth}
                  y={y}
                  width={fillWidth}
                  height={barHeight}
                  rx={4}
                  fill={FILL}
                />
              )}
              <text
                x={labelWidth + trackWidth + 8}
                y={y + barHeight - 2}
                className="report-chart__value"
              >
                {row.allocated}/{row.beds} · {rate.toFixed(0)}%
              </text>
              <title>{`${row.label}: ${row.allocated} of ${row.beds} beds used (${rate.toFixed(0)}%)`}</title>
            </g>
          );
        })}
      </svg>
      <figcaption className="report-legend">
        <span className="report-legend__item">
          <span
            className="report-legend__swatch"
            style={{ background: FILL }}
            aria-hidden="true"
          />
          Beds used
        </span>
        <span className="report-legend__item">
          <span
            className="report-legend__swatch"
            style={{ background: TRACK }}
            aria-hidden="true"
          />
          Beds free
        </span>
      </figcaption>
    </figure>
  );
};
