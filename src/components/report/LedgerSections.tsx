// src/components/report/LedgerSections.tsx
// The four short money-and-supplies sections. One component per report section;
// grouped in one file because each is a compact ledger table.
import React from "react";
import type {
  ReportFinancials,
  ReportFood,
  ReportInventory,
  ReportPledges,
} from "@/lib/report-types";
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

export const PledgesSection: React.FC<{ pledges: ReportPledges; index: number }> = ({
  pledges,
  index,
}) => (
  <Section
    index={index}
    title="Pledges"
    description="Money promised during camp, and how much of it came in."
  >
    {pledges.pledge_count === 0 ? (
      <Empty what="pledges" />
    ) : (
      <>
        <StatRow>
          <Stat
            label="Pledged"
            value={currency(pledges.total_pledged)}
            detail={`${number(pledges.pledge_count)} pledges`}
          />
          <Stat
            label="Received"
            value={currency(pledges.total_fulfilled)}
            detail={`${percent(pledges.fulfillment_rate)} redeemed`}
          />
          <Stat
            label="Still promised"
            value={currency(pledges.total_outstanding)}
            detail="Not yet received"
          />
          <Stat
            label="Fully redeemed"
            value={number(pledges.fully_fulfilled_count)}
            detail={`of ${number(pledges.pledge_count)} pledges`}
          />
        </StatRow>

        <Table columns={["Status", "Pledges", "Amount"]}>
          {pledges.by_status.map((row) => (
            <tr key={row.status}>
              <td>{titleCase(row.status)}</td>
              <td className="is-numeric">{number(row.count)}</td>
              <td className="is-numeric">{currency(row.amount)}</td>
            </tr>
          ))}
        </Table>
      </>
    )}
  </Section>
);

export const FinancialsSection: React.FC<{
  financials: ReportFinancials;
  index: number;
}> = ({ financials, index }) => (
  <Section
    index={index}
    title="Income and expenditure"
    description="All money recorded against this camp outside of camper fees."
  >
    {financials.transaction_count === 0 ? (
      <Empty what="financial transactions" />
    ) : (
      <>
        <StatRow>
          <Stat label="Income" value={currency(financials.total_income)} />
          <Stat label="Expenditure" value={currency(financials.total_expense)} />
          <Stat
            label="Net"
            value={currency(financials.net)}
            detail={financials.net >= 0 ? "Surplus" : "Deficit"}
          />
          <Stat
            label="Transactions"
            value={number(financials.transaction_count)}
            detail="Recorded entries"
          />
        </StatRow>

        <Table columns={["Type", "Category", "Entries", "Amount"]} numericFrom={2}>
          {financials.by_category.map((row) => (
            <tr key={`${row.transaction_type}-${row.transaction_category}`}>
              <td>{titleCase(row.transaction_type)}</td>
              <td>{titleCase(row.transaction_category)}</td>
              <td className="is-numeric">{number(row.count)}</td>
              <td className="is-numeric">{currency(row.amount)}</td>
            </tr>
          ))}
        </Table>
      </>
    )}
  </Section>
);

export const InventorySection: React.FC<{
  inventory: ReportInventory;
  index: number;
}> = ({ inventory, index }) => (
  <Section
    index={index}
    title="Inventory and sales"
    description="Stock held for the camp and what was sold."
  >
    {inventory.item_count === 0 && inventory.sales.purchase_count === 0 ? (
      <Empty what="inventory items or sales" />
    ) : (
      <>
        <StatRow>
          <Stat
            label="Stock value"
            value={currency(inventory.total_stock_value)}
            detail={`${number(inventory.item_count)} item types`}
          />
          <Stat
            label="Sales"
            value={currency(inventory.sales.total_sales)}
            detail={`${number(inventory.sales.purchase_count)} purchases`}
          />
          <Stat
            label="Awaiting collection"
            value={number(inventory.sales.unsupplied_count)}
            detail="Bought but not handed over"
          />
        </StatRow>

        {inventory.items.length > 0 && (
          <Table columns={["Item", "Type", "Unit cost", "Quantity", "Stock value"]} numericFrom={2}>
            {inventory.items.map((row) => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td>{titleCase(row.inventory_type)}</td>
                <td className="is-numeric">{currency(row.cost)}</td>
                <td className="is-numeric">{number(row.quantity)}</td>
                <td className="is-numeric">{currency(row.stock_value)}</td>
              </tr>
            ))}
          </Table>
        )}

        {inventory.sales.unsupplied_count > 0 && (
          <Note>
            {number(inventory.sales.unsupplied_count)} purchase
            {inventory.sales.unsupplied_count === 1 ? " has" : "s have"} been paid for
            but not yet marked as handed over.
          </Note>
        )}
      </>
    )}
  </Section>
);

export const FoodSection: React.FC<{
  food: ReportFood;
  index: number;
}> = ({ food, index }) => (
  <Section
    index={index}
    title="Catering"
    description="Meals recorded and how many campers they reached."
  >
    {food.total_meals_recorded === 0 ? (
      <Empty what="meals" />
    ) : (
      <>
        <StatRow>
          <Stat
            label="Meal entries"
            value={number(food.total_meals_recorded)}
            detail={`${number(food.total_quantity)} portions in total`}
          />
          <Stat
            label="Servings recorded"
            value={number(food.allocations_recorded)}
            detail="Individual hand-outs logged"
          />
          <Stat
            label="Campers reached"
            value={number(food.campers_served)}
            detail={`${percent(food.coverage_rate)} of those registered`}
          />
        </StatRow>

        <Table columns={["Meal", "Entries", "Portions"]}>
          {food.by_category.map((row) => (
            <tr key={row.category}>
              <td>{titleCase(row.category)}</td>
              <td className="is-numeric">{number(row.entries)}</td>
              <td className="is-numeric">{number(row.quantity)}</td>
            </tr>
          ))}
        </Table>

        {food.by_vendor.length > 0 && (
          <Table columns={["Vendor", "Entries", "Portions"]} caption="By vendor">
            {food.by_vendor.map((row) => (
              <tr key={row.vendor}>
                <td>{row.vendor}</td>
                <td className="is-numeric">{number(row.entries)}</td>
                <td className="is-numeric">{number(row.quantity)}</td>
              </tr>
            ))}
          </Table>
        )}
      </>
    )}
  </Section>
);
