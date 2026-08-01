// src/components/report/charts/PaymentStatusChart.tsx
import React from "react";

/**
 * Payment status is ordinal - degree of settlement - so it uses a single-hue
 * ramp rather than a red/amber/green status set. Lightness carries the meaning,
 * which survives both colour-vision deficiency and a black-and-white printer.
 * (Validated: monotone lightness, adjacent ΔL >= 0.06, light end 2.11:1 on white.)
 */
const STEPS = [
  { key: "fully", label: "Fully paid", fill: "#1c5cab" },
  { key: "partial", label: "Part paid", fill: "#3987e5" },
  { key: "unpaid", label: "Not paid", fill: "#86b6ef" },
] as const;

interface Props {
  fullyPaid: number;
  partiallyPaid: number;
  unpaid: number;
}

export const PaymentStatusChart: React.FC<Props> = ({
  fullyPaid,
  partiallyPaid,
  unpaid,
}) => {
  const values = [fullyPaid, partiallyPaid, unpaid];
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total === 0) return null;

  const width = 720;
  const barY = 8;
  const barHeight = 34;
  const gap = 2; // surface gap between segments

  let cursor = 0;
  const segments = STEPS.map((step, i) => {
    const value = values[i];
    const segmentWidth = (value / total) * width;
    const segment = { ...step, value, x: cursor, width: segmentWidth };
    cursor += segmentWidth;
    return segment;
  });

  return (
    <figure className="report-figure">
      <svg
        viewBox={`0 0 ${width} ${barY + barHeight + 8}`}
        className="report-chart"
        role="img"
        aria-label={segments
          .map((segment) => `${segment.label}: ${segment.value} campers`)
          .join("; ")}
      >
        {segments.map((segment, i) => {
          const drawWidth = Math.max(
            segment.width - (i < segments.length - 1 ? gap : 0),
            0
          );
          if (drawWidth <= 0) return null;
          // Only label the segment when the text will actually fit inside it.
          const showLabel = drawWidth > 66;
          return (
            <g key={segment.key}>
              <rect
                x={segment.x}
                y={barY}
                width={drawWidth}
                height={barHeight}
                rx={4}
                fill={segment.fill}
              />
              {showLabel && (
                <text
                  x={segment.x + 10}
                  y={barY + barHeight / 2 + 4}
                  className={
                    segment.key === "unpaid"
                      ? "report-chart__inlay is-dark"
                      : "report-chart__inlay"
                  }
                >
                  {segment.value}
                </text>
              )}
              <title>{`${segment.label}: ${segment.value} campers`}</title>
            </g>
          );
        })}
      </svg>
      <figcaption className="report-legend">
        {segments.map((segment) => (
          <span key={segment.key} className="report-legend__item">
            <span
              className="report-legend__swatch"
              style={{ background: segment.fill }}
              aria-hidden="true"
            />
            {segment.label}
            <span className="report-legend__value">{segment.value}</span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
};
