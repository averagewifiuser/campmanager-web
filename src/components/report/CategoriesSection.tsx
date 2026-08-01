// src/components/report/CategoriesSection.tsx
import React from "react";
import type { ReportCategory } from "@/lib/report-types";
import { CategorySplitChart } from "./charts/CategorySplitChart";
import { Empty, Note, Section, Table, currency, number, percent } from "./ReportShell";

interface Props {
  categories: ReportCategory[];
  index: number;
}

export const CategoriesSection: React.FC<Props> = ({ categories, index }) => {
  const withCampers = categories.filter((row) => row.count > 0);
  const totalDiscount = categories.reduce(
    (sum, row) => sum + row.total_discount_given,
    0
  );

  return (
    <Section
      index={index}
      title="Camper categories"
      description="How campers were classified, and what each category cost in discounts."
    >
      {withCampers.length === 0 ? (
        <Empty what="categorised registrations" />
      ) : (
        <>
          <CategorySplitChart
            data={withCampers.map((row) => ({ label: row.name, value: row.count }))}
          />

          <Table
            columns={[
              "Category",
              "Campers",
              "Share",
              "Checked in",
              "Fees due",
              "Collected",
              "Discount given",
            ]}
          >
            {categories.map((row) => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td className="is-numeric">{number(row.count)}</td>
                <td className="is-numeric">{percent(row.share)}</td>
                <td className="is-numeric">{number(row.checked_in)}</td>
                <td className="is-numeric">{currency(row.expected_revenue)}</td>
                <td className="is-numeric">{currency(row.collected_revenue)}</td>
                <td className="is-numeric">{currency(row.total_discount_given)}</td>
              </tr>
            ))}
          </Table>

          {totalDiscount > 0 && (
            <Note>
              Discounts across all categories came to {currency(totalDiscount)} of
              forgone fees.
            </Note>
          )}
        </>
      )}
    </Section>
  );
};
