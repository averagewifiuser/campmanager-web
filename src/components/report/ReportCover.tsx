import { count, dayRange, percent as share } from "@/lib/format";
import type { ReportCamp, ReportSummary } from "@/lib/report-types";
import { longDate, number, percent } from "@/lib/report-format";

/** The camp in one sentence, then the figures behind it. */
export function ReportCover({ camp, summary }: { camp: ReportCamp; summary: ReportSummary }) {
  const dates = camp.start_date && camp.end_date ? dayRange(camp.start_date, camp.end_date) : longDate(camp.start_date);
  const collected = share(summary.collected_revenue, summary.expected_revenue);
  return (
    <header className="report-cover">
      <h2 className="report-cover__title">{camp.name}</h2>
      <p className="report-cover__dates">{[dates, camp.location].filter(Boolean).join(", ")}</p>
      <p className="report-cover__lead">
        {number(summary.total_checked_in)} of {count(summary.total_registered, "registered camper")} arrived, and {collected}% of fees are collected.
      </p>
      <dl className="report-cover__facts">
        <div><dt>Of registered arrived</dt><dd>{percent(summary.check_in_rate)}</dd></div>
        <div><dt>Of fees collected</dt><dd>{percent(summary.collection_rate)}</dd></div>
        <div><dt>Of places filled</dt><dd>{percent(summary.capacity_utilization)}</dd></div>
      </dl>
      <p className="report-cover__meta">Made on {longDate(camp.generated_at)}</p>
    </header>
  );
}
