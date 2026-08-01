// src/components/report/PaymentsSection.tsx
import React from "react";
import type { ReportPayments } from "@/lib/report-types";
import { PaymentStatusChart } from "./charts/PaymentStatusChart";
import {
  Empty,
  Note,
  Section,
  Stat,
  StatRow,
  Table,
  currency,
  number,
  percent,
  titleCase,
} from "./ReportShell";

interface Props {
  payments: ReportPayments;
  totalRegistered: number;
  index: number;
}

export const PaymentsSection: React.FC<Props> = ({
  payments,
  totalRegistered,
  index,
}) => {
  const settledCount =
    payments.fully_paid_count + payments.partially_paid_count + payments.unpaid_count;

  return (
    <Section
      index={index}
      title="Payments"
      description="What was owed, what came in, and what is still outstanding."
    >
      {settledCount === 0 ? (
        <Empty what="registrations to bill" />
      ) : (
        <>
          <StatRow>
            <Stat
              label="Fees due"
              value={currency(payments.expected_total)}
              detail="After discounts"
            />
            <Stat
              label="Collected"
              value={currency(payments.collected_total)}
              detail={`${percent(payments.collection_rate)} of fees due`}
            />
            <Stat
              label="Outstanding"
              value={currency(payments.outstanding_total)}
              detail={`${number(payments.partially_paid_count + payments.unpaid_count)} campers owing`}
            />
            <Stat
              label="Payments recorded"
              value={number(payments.payment_count)}
              detail="Individual transactions"
            />
          </StatRow>

          <PaymentStatusChart
            fullyPaid={payments.fully_paid_count}
            partiallyPaid={payments.partially_paid_count}
            unpaid={payments.unpaid_count}
          />

          <Table columns={["Payment status", "Campers", "Share"]}>
            <tr>
              <td>Paid in full</td>
              <td className="is-numeric">{number(payments.fully_paid_count)}</td>
              <td className="is-numeric">
                {percent((payments.fully_paid_count / totalRegistered) * 100)}
              </td>
            </tr>
            <tr>
              <td>Part paid</td>
              <td className="is-numeric">{number(payments.partially_paid_count)}</td>
              <td className="is-numeric">
                {percent((payments.partially_paid_count / totalRegistered) * 100)}
              </td>
            </tr>
            <tr>
              <td>Nothing paid</td>
              <td className="is-numeric">{number(payments.unpaid_count)}</td>
              <td className="is-numeric">
                {percent((payments.unpaid_count / totalRegistered) * 100)}
              </td>
            </tr>
          </Table>

          {payments.by_channel.length > 0 && (
            <Table
              columns={["How they paid", "Payments", "Amount"]}
              caption="Payment methods"
            >
              {payments.by_channel.map((row) => (
                <tr key={row.channel}>
                  <td>{titleCase(row.channel)}</td>
                  <td className="is-numeric">{number(row.count)}</td>
                  <td className="is-numeric">{currency(row.amount)}</td>
                </tr>
              ))}
            </Table>
          )}

          {payments.flag_mismatch_count > 0 && (
            <Note>
              {number(payments.flag_mismatch_count)} camper
              {payments.flag_mismatch_count === 1 ? "" : "s"} have a "paid" tick that
              disagrees with the payments recorded against them. The figures above
              follow the payment records. Worth a look before next camp.
            </Note>
          )}
        </>
      )}
    </Section>
  );
};
