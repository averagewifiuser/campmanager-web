import React from "react";
import type { ReportChurches } from "@/lib/report-types";
import { CategorySplitChart } from "./charts/CategorySplitChart";
import { currency, number } from "@/lib/report-format";
import { Empty, Note, Section, Table } from "./ReportShell";

interface Props {
  churches: ReportChurches;
  index: number;
}

export const ChurchesSection: React.FC<Props> = ({ churches, index }) => {
  const hasData = churches.by_church.length > 0;

  return (
    <Section
      index={index}
      title="Church participation"
      description="Which churches sent campers, and where they came from."
    >
      {!hasData ? (
        <Empty what="church registrations" />
      ) : (
        <>
          <CategorySplitChart
            data={churches.by_church.map((row) => ({
              label: row.name,
              value: row.count,
            }))}
          />

          <Table columns={["Church", "District", "Campers", "Checked in", "Collected"]} numericFrom={2}>
            {churches.by_church.map((row) => (
              <tr key={`${row.name}-${row.district ?? ""}`}>
                <td>{row.name}</td>
                <td>{row.district ?? "Not given"}</td>
                <td className="is-numeric">{number(row.count)}</td>
                <td className="is-numeric">{number(row.checked_in)}</td>
                <td className="is-numeric">{currency(row.collected)}</td>
              </tr>
            ))}
          </Table>

          {churches.by_region.length > 0 && (
            <Table columns={["Region", "Campers"]} caption="Spread by region">
              {churches.by_region.map((row) => (
                <tr key={row.region}>
                  <td>{row.region}</td>
                  <td className="is-numeric">{number(row.count)}</td>
                </tr>
              ))}
            </Table>
          )}

          <Note>
            {number(churches.total_churches_represented)} of{" "}
            {number(churches.total_churches_registered)} registered churches actually
            sent campers.
          </Note>
        </>
      )}
    </Section>
  );
};
