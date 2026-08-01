// src/components/report/ReportCover.tsx
import React from "react";
import type { ReportCamp, ReportSummary } from "@/lib/report-types";
import { longDate, number, percent } from "./ReportShell";

interface Props {
  camp: ReportCamp;
  summary: ReportSummary;
}

export const ReportCover: React.FC<Props> = ({ camp, summary }) => {
  const dates =
    camp.start_date && camp.end_date
      ? `${longDate(camp.start_date)} — ${longDate(camp.end_date)}`
      : longDate(camp.start_date);

  return (
    <header className="report-cover">
      <p className="report-cover__eyebrow">Camp report</p>
      <h1 className="report-cover__title">{camp.name}</h1>
      <p className="report-cover__dates">{dates}</p>
      {camp.location && <p className="report-cover__location">{camp.location}</p>}

      <dl className="report-cover__facts">
        <div>
          <dt>Campers registered</dt>
          <dd>{number(summary.total_registered)}</dd>
        </div>
        <div>
          <dt>Checked in</dt>
          <dd>
            {number(summary.total_checked_in)}{" "}
            <span className="report-cover__sub">({percent(summary.check_in_rate)})</span>
          </dd>
        </div>
        <div>
          <dt>Capacity used</dt>
          <dd>
            {percent(summary.capacity_utilization)}{" "}
            <span className="report-cover__sub">of {number(summary.capacity)}</span>
          </dd>
        </div>
      </dl>

      <p className="report-cover__meta">
        Generated {longDate(camp.generated_at)}
      </p>
    </header>
  );
};
