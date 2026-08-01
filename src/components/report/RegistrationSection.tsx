// src/components/report/RegistrationSection.tsx
import React from "react";
import type { ReportRegistration, ReportSummary } from "@/lib/report-types";
import { RegistrationCurveChart } from "./charts/RegistrationCurveChart";
import { Empty, Note, Row, Section, Table, longDate, number, percent } from "./ReportShell";

interface Props {
  registration: ReportRegistration;
  summary: ReportSummary;
  deadline: string | null;
  index: number;
}

export const RegistrationSection: React.FC<Props> = ({
  registration,
  summary,
  deadline,
  index,
}) => {
  const hasSignups = registration.by_date.length > 0;

  return (
    <Section
      index={index}
      title="Registration and turnout"
      description="When people signed up, and how many of them arrived."
    >
      {!hasSignups ? (
        <Empty what="registrations" />
      ) : (
        <>
          <RegistrationCurveChart data={registration.by_date} deadline={deadline} />

          <Table columns={["Measure", "Count", "Share"]}>
            <Row
              cells={[
                "Registered",
                number(summary.total_registered),
                percent(100),
              ]}
            />
            <Row
              cells={[
                "Checked in",
                number(summary.total_checked_in),
                percent(summary.check_in_rate),
              ]}
            />
            <Row
              cells={[
                "Did not turn up",
                number(summary.no_show_count),
                percent(summary.no_show_rate),
              ]}
            />
          </Table>

          <Note>
            First sign-up {longDate(registration.first_registration)}; last sign-up{" "}
            {longDate(registration.last_registration)}.
            {registration.registrations_after_deadline > 0 && (
              <>
                {" "}
                {number(registration.registrations_after_deadline)} registration
                {registration.registrations_after_deadline === 1 ? "" : "s"} came in
                after the published deadline.
              </>
            )}
          </Note>

          {registration.by_link.length > 0 && (
            <Table columns={["Registration route", "Campers"]} caption="How people registered">
              {registration.by_link.map((row) => (
                <tr key={row.link_name}>
                  <td>{row.link_name}</td>
                  <td className="is-numeric">{number(row.count)}</td>
                </tr>
              ))}
            </Table>
          )}
        </>
      )}
    </Section>
  );
};
