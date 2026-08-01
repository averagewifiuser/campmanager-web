// src/components/report/CustomFieldsSection.tsx
import React from "react";
import type { ReportCustomField } from "@/lib/report-types";
import { CategorySplitChart } from "./charts/CategorySplitChart";
import { Empty, Note, Section, Table, number, percent } from "./ReportShell";

interface Props {
  fields: ReportCustomField[];
  totalRegistered: number;
  index: number;
}

/**
 * Answer counts for the camp's own registration questions. Each field gets its
 * own table; the largest also gets a chart, since one chart per field would
 * swamp the report.
 */
export const CustomFieldsSection: React.FC<Props> = ({
  fields,
  totalRegistered,
  index,
}) => {
  const answerable = fields.filter((field) => field.options.length > 0);

  return (
    <Section
      index={index}
      title="Registration questions"
      description="How campers answered the questions on your registration form."
    >
      {answerable.length === 0 ? (
        <Empty what="answers to custom questions" />
      ) : (
        answerable.map((field, position) => (
          <div key={field.field_name} className="report-subsection">
            <h3 className="report-subsection__title">{field.field_name}</h3>

            {position === 0 && (
              <CategorySplitChart
                data={field.options.map((option) => ({
                  label: option.option,
                  value: option.count,
                }))}
              />
            )}

            <Table columns={["Answer", "Campers", "Share"]}>
              {field.options.map((option) => (
                <tr key={option.option}>
                  <td>{option.option}</td>
                  <td className="is-numeric">{number(option.count)}</td>
                  <td className="is-numeric">{percent(option.share)}</td>
                </tr>
              ))}
            </Table>

            <Note>
              {number(field.answered_count)} of {number(totalRegistered)} campers
              answered ({percent(field.answered_rate)}).
              {field.unanswered_count > 0 && (
                <> {number(field.unanswered_count)} left it blank.</>
              )}
              {field.is_multi_select && (
                <>
                  {" "}
                  Campers could pick more than one answer, so the counts add up to
                  more than the number of campers.
                </>
              )}
              {field.options_truncated > 0 && (
                <>
                  {" "}
                  Showing the most common answers; {number(field.options_truncated)}{" "}
                  rarer ones are not listed.
                </>
              )}
            </Note>
          </div>
        ))
      )}
    </Section>
  );
};
