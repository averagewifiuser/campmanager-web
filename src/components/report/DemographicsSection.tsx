// src/components/report/DemographicsSection.tsx
import React from "react";
import type { ReportDemographics } from "@/lib/report-types";
import { CategorySplitChart } from "./charts/CategorySplitChart";
import { Empty, Note, Section, Table, number, percent, titleCase } from "./ReportShell";

interface Props {
  demographics: ReportDemographics;
  totalRegistered: number;
  index: number;
}

export const DemographicsSection: React.FC<Props> = ({
  demographics,
  totalRegistered,
  index,
}) => {
  if (!totalRegistered) {
    return (
      <Section index={index} title="Who came" description="Age and gender of the campers.">
        <Empty what="registrations" />
      </Section>
    );
  }

  return (
    <Section index={index} title="Who came" description="Age and gender of the campers.">
      <CategorySplitChart
        data={demographics.by_age_band.map((row) => ({
          label: row.band,
          value: row.count,
        }))}
      />

      <Table columns={["Age group", "Campers", "Share"]}>
        {demographics.by_age_band.map((row) => (
          <tr key={row.band}>
            <td>{row.band}</td>
            <td className="is-numeric">{number(row.count)}</td>
            <td className="is-numeric">
              {percent((row.count / totalRegistered) * 100)}
            </td>
          </tr>
        ))}
      </Table>

      <Table columns={["Gender", "Campers", "Share"]}>
        {demographics.by_sex.map((row) => (
          <tr key={row.sex}>
            <td>{titleCase(row.sex)}</td>
            <td className="is-numeric">{number(row.count)}</td>
            <td className="is-numeric">
              {percent((row.count / totalRegistered) * 100)}
            </td>
          </tr>
        ))}
      </Table>

      <Note>
        Ages ran from {number(demographics.age_min)} to {number(demographics.age_max)},
        averaging {demographics.age_average.toFixed(1)} with a midpoint of{" "}
        {demographics.age_median.toFixed(1)}.
      </Note>
    </Section>
  );
};
