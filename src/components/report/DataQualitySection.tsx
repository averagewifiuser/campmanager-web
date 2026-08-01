// src/components/report/DataQualitySection.tsx
import React from "react";
import type { ReportDataQuality, ReportPayments } from "@/lib/report-types";
import { Section, Table, number } from "./ReportShell";

interface Props {
  quality: ReportDataQuality;
  payments: ReportPayments;
  unallocatedCampers: number;
  index: number;
}

/**
 * Gaps in the record rather than findings about the camp. Kept last, and only
 * rendered when something actually needs attention.
 */
export const DataQualitySection: React.FC<Props> = ({
  quality,
  payments,
  unallocatedCampers,
  index,
}) => {
  const checks = [
    {
      label: "Campers marked paid without matching payments",
      value: payments.flag_mismatch_count,
      why: "The report follows payment records, not the tick box.",
    },
    {
      label: "Payments covering more than one camper",
      value: quality.shared_payments_detected,
      why: "Split across those campers in proportion to what each owed.",
    },
    {
      label: "Payments not linked to any camper",
      value: quality.payments_not_linked_to_any_registration,
      why: "Counted in total collections but not against anyone's balance.",
    },
    {
      label: "Campers with no bed allocated",
      value: unallocatedCampers,
      why: "Either not allocated, or allocated outside the system.",
    },
    {
      label: "Checked in but never given a bed",
      value: quality.checked_in_without_bed,
      why: "These arrived on site with no room recorded.",
    },
    {
      label: "Campers with no email address",
      value: quality.registrations_missing_email,
      why: "Cannot be reached by email for next camp.",
    },
  ].filter((check) => check.value > 0);

  if (checks.length === 0) return null;

  return (
    <Section
      index={index}
      title="Gaps in the record"
      description="Things worth tidying before the next camp. These describe the record keeping, not the camp itself."
    >
      <Table columns={["Check", "Count", "What it means"]} numericFrom={1}>
        {checks.map((check) => (
          <tr key={check.label}>
            <td>{check.label}</td>
            <td className="is-numeric">{number(check.value)}</td>
            <td className="report-table__why">{check.why}</td>
          </tr>
        ))}
      </Table>
    </Section>
  );
};
