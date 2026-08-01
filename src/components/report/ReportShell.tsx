// src/components/report/ReportShell.tsx
// Shared building blocks for the camp report document.
// Numbers are the content here, so everything numeric is set in tabular figures.
import React from "react";

export const currency = (value: number | null | undefined): string => {
  const amount = Number(value ?? 0);
  try {
    return new Intl.NumberFormat("en-GH", {
      style: "currency",
      currency: "GHS",
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `GH₵${amount.toFixed(2)}`;
  }
};

export const number = (value: number | null | undefined): string =>
  new Intl.NumberFormat("en-GH").format(Number(value ?? 0));

export const percent = (value: number | null | undefined): string =>
  `${Number(value ?? 0).toFixed(1)}%`;

export const longDate = (value: string | null | undefined): string => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export const shortDate = (value: string | null | undefined): string => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

/** Turn snake_case / lowercase enum values into readable label text. */
export const titleCase = (value: string | null | undefined): string => {
  if (!value) return "Unspecified";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

interface SectionProps {
  index: number;
  title: string;
  description?: string;
  children: React.ReactNode;
}

/**
 * A numbered report section. The numbering is real: the report is read in order,
 * and the numbers let the team refer to "section 6" when discussing it.
 */
export const Section: React.FC<SectionProps> = ({
  index,
  title,
  description,
  children,
}) => (
  <section className="report-section">
    <header className="report-section__head">
      <span className="report-section__index">
        {String(index).padStart(2, "0")}
      </span>
      <div>
        <h2 className="report-section__title">{title}</h2>
        {description && <p className="report-section__desc">{description}</p>}
      </div>
    </header>
    <div className="report-section__body">{children}</div>
  </section>
);

interface StatProps {
  label: string;
  value: string;
  detail?: string;
}

export const Stat: React.FC<StatProps> = ({ label, value, detail }) => (
  <div className="report-stat">
    <span className="report-stat__label">{label}</span>
    <span className="report-stat__value">{value}</span>
    {detail && <span className="report-stat__detail">{detail}</span>}
  </div>
);

export const StatRow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="report-stats">{children}</div>
);

export const DEFAULT_PAGE_SIZE = 25;

interface TableProps {
  columns: string[];
  /** Column indexes rendered right-aligned with tabular figures. */
  numericFrom?: number;
  children: React.ReactNode;
  caption?: string;
  /** Rows per screen page. Pass 0 to never paginate. */
  pageSize?: number;
}

/**
 * A report table that pages on screen but prints whole.
 *
 * Every row stays in the DOM; rows outside the current page are hidden with CSS
 * and revealed again under `@media print`. Paginating by slicing the array would
 * mean the PDF only ever contained the page you happened to be looking at.
 */
export const Table: React.FC<TableProps> = ({
  columns,
  numericFrom = 1,
  children,
  caption,
  pageSize = DEFAULT_PAGE_SIZE,
}) => {
  const rows = React.Children.toArray(children);
  const [page, setPage] = React.useState(0);

  const paginated = pageSize > 0 && rows.length > pageSize;
  const pageCount = paginated ? Math.ceil(rows.length / pageSize) : 1;
  const current = Math.min(page, pageCount - 1);
  const start = current * pageSize;
  const end = start + pageSize;

  const bodyRows = rows.map((row, i) => {
    if (!paginated || !React.isValidElement(row)) return row;
    const onPage = i >= start && i < end;
    if (onPage) return row;
    const element = row as React.ReactElement<{ className?: string }>;
    const existing = element.props.className ?? "";
    return React.cloneElement(element, {
      className: `${existing} report-row--offpage`.trim(),
    });
  });

  return (
    <div className="report-table-wrap">
      <table className="report-table">
        {caption && <caption className="report-table__caption">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column, i) => (
              <th key={column} className={i >= numericFrom ? "is-numeric" : undefined}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{bodyRows}</tbody>
      </table>

      {paginated && (
        <div className="report-pager no-print">
          <span className="report-pager__status">
            Showing {start + 1}–{Math.min(end, rows.length)} of {rows.length}
            <span className="report-pager__all"> · all {rows.length} are included in the PDF</span>
          </span>
          <span className="report-pager__controls">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current === 0}
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current >= pageCount - 1}
            >
              Next
            </button>
          </span>
        </div>
      )}
    </div>
  );
};

/** A table row where every cell after `numericFrom` is right-aligned. */
export const Row: React.FC<{
  cells: React.ReactNode[];
  numericFrom?: number;
  className?: string;
}> = ({ cells, numericFrom = 1, className }) => (
  <tr className={className}>
    {cells.map((cell, i) => (
      <td key={i} className={i >= numericFrom ? "is-numeric" : undefined}>
        {cell}
      </td>
    ))}
  </tr>
);

/**
 * Shown when a section has no records. Says nothing was recorded rather than
 * disappearing, so absence of tracking is distinguishable from absence of data.
 */
export const Empty: React.FC<{ what: string }> = ({ what }) => (
  <p className="report-empty">No {what} were recorded for this camp.</p>
);

export const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="report-note">{children}</p>
);
