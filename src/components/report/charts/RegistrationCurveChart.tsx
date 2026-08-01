// src/components/report/charts/RegistrationCurveChart.tsx
import React from "react";
import type { RegistrationByDate } from "@/lib/report-types";
import { shortDate } from "../ReportShell";

const SERIES = "#2a78d6";
const GRID = "#e1e0d9";
const AXIS = "#c3c2b7";
const MUTED = "#898781";

interface Props {
  data: RegistrationByDate[];
  deadline?: string | null;
}

/**
 * Cumulative sign-ups over time. One series, so no legend - the title names it.
 */
export const RegistrationCurveChart: React.FC<Props> = ({ data, deadline }) => {
  if (data.length < 2) return null;

  const width = 720;
  const height = 240;
  const padLeft = 44;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 32;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const times = data.map((point) => new Date(point.date).getTime());
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);
  const span = maxTime - minTime || 1;
  const maxValue = Math.max(...data.map((point) => point.cumulative), 1);

  const x = (time: number) => padLeft + ((time - minTime) / span) * plotWidth;
  const y = (value: number) => padTop + plotHeight - (value / maxValue) * plotHeight;

  const points = data.map((point, i) => ({
    x: x(times[i]),
    y: y(point.cumulative),
    ...point,
  }));

  const line = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area =
    `${padLeft},${padTop + plotHeight} ` +
    line +
    ` ${points[points.length - 1].x.toFixed(1)},${padTop + plotHeight}`;

  // Four gridlines is enough to read the scale without competing with the data.
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) =>
    Math.round(maxValue * fraction)
  );
  const uniqueTicks = Array.from(new Set(ticks));

  const deadlineTime = deadline ? new Date(deadline).getTime() : null;
  const showDeadline =
    deadlineTime !== null &&
    !Number.isNaN(deadlineTime) &&
    deadlineTime >= minTime &&
    deadlineTime <= maxTime;

  return (
    <figure className="report-figure">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="report-chart"
        role="img"
        aria-label={`Cumulative registrations rising to ${maxValue} by ${data[data.length - 1].date}`}
      >
        {uniqueTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={y(tick)}
              y2={y(tick)}
              stroke={GRID}
              strokeWidth={1}
            />
            <text x={padLeft - 8} y={y(tick) + 4} textAnchor="end" className="report-chart__tick">
              {tick}
            </text>
          </g>
        ))}

        <polygon points={area} fill={SERIES} opacity={0.08} />
        <polyline
          points={line}
          fill="none"
          stroke={SERIES}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {showDeadline && (
          <g>
            <line
              x1={x(deadlineTime as number)}
              x2={x(deadlineTime as number)}
              y1={padTop}
              y2={padTop + plotHeight}
              stroke={MUTED}
              strokeWidth={1}
              strokeDasharray="4 3"
            />
            <text
              x={x(deadlineTime as number) - 6}
              y={padTop + 10}
              textAnchor="end"
              className="report-chart__annotation"
            >
              Deadline
            </text>
          </g>
        )}

        {/* Only the final point is marked and labelled - a number on every point is noise. */}
        <circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r={4}
          fill={SERIES}
          stroke="#ffffff"
          strokeWidth={2}
        />
        <text
          x={points[points.length - 1].x - 8}
          y={points[points.length - 1].y - 8}
          textAnchor="end"
          className="report-chart__value"
        >
          {maxValue}
        </text>

        <line
          x1={padLeft}
          x2={width - padRight}
          y1={padTop + plotHeight}
          y2={padTop + plotHeight}
          stroke={AXIS}
          strokeWidth={1}
        />
        <text x={padLeft} y={height - 10} className="report-chart__tick">
          {shortDate(data[0].date)}
        </text>
        <text x={width - padRight} y={height - 10} textAnchor="end" className="report-chart__tick">
          {shortDate(data[data.length - 1].date)}
        </text>

        {points.map((point) => (
          <title key={point.date}>{`${point.date}: ${point.cumulative} total`}</title>
        ))}
      </svg>
    </figure>
  );
};
