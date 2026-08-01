// src/components/report/SummarySection.tsx
import React from "react";
import type { ReportSummary } from "@/lib/report-types";
import { Section, Stat, StatRow, currency, number, percent } from "./ReportShell";

export const SummarySection: React.FC<{ summary: ReportSummary; index: number }> = ({
  summary,
  index,
}) => (
  <Section
    index={index}
    title="At a glance"
    description="The headline figures for this camp."
  >
    <StatRow>
      <Stat
        label="Registered"
        value={number(summary.total_registered)}
        detail={`${percent(summary.capacity_utilization)} of ${number(summary.capacity)} places`}
      />
      <Stat
        label="Checked in"
        value={number(summary.total_checked_in)}
        detail={`${percent(summary.check_in_rate)} turned up`}
      />
      <Stat
        label="Did not turn up"
        value={number(summary.no_show_count)}
        detail={`${percent(summary.no_show_rate)} of those registered`}
      />
      <Stat
        label="Beds used"
        value={`${number(summary.beds_allocated)} / ${number(summary.beds_available)}`}
        detail="Allocated against available"
      />
      <Stat
        label="Fees collected"
        value={currency(summary.collected_revenue)}
        detail={`${percent(summary.collection_rate)} of fees due`}
      />
      <Stat
        label="Fees expected"
        value={currency(summary.expected_revenue)}
        detail="After category discounts"
      />
      <Stat
        label="Still owed"
        value={currency(summary.outstanding_balance)}
        detail="Across all campers"
      />
    </StatRow>
  </Section>
);
