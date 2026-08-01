// src/pages/CampReportPage.tsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Printer, RefreshCw, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FullPageLoader } from "@/components/ui/full-page-loader";
import { handleApiError, reportApi } from "@/lib/api";
import type { CampReport } from "@/lib/report-types";

import { ReportCover } from "@/components/report/ReportCover";
import { SummarySection } from "@/components/report/SummarySection";
import { RegistrationSection } from "@/components/report/RegistrationSection";
import { DemographicsSection } from "@/components/report/DemographicsSection";
import { CategoriesSection } from "@/components/report/CategoriesSection";
import { CustomFieldsSection } from "@/components/report/CustomFieldsSection";
import { ChurchesSection } from "@/components/report/ChurchesSection";
import { PaymentsSection } from "@/components/report/PaymentsSection";
import { AccommodationSection } from "@/components/report/AccommodationSection";
import {
  FinancialsSection,
  FoodSection,
  InventorySection,
  PledgesSection,
} from "@/components/report/LedgerSections";
import { DataQualitySection } from "@/components/report/DataQualitySection";

import "@/styles/report-print.css";

/**
 * The report's sections, in printed order. Each renders itself given the report
 * and its position, so numbering follows what is actually shown - hide a section
 * and the rest renumber rather than leaving a gap.
 */
const SECTIONS: {
  key: string;
  label: string;
  render: (report: CampReport, index: number) => React.ReactNode;
}[] = [
  {
    key: "summary",
    label: "At a glance",
    render: (r, i) => <SummarySection summary={r.summary} index={i} />,
  },
  {
    key: "registration",
    label: "Registration and turnout",
    render: (r, i) => (
      <RegistrationSection
        registration={r.registration}
        summary={r.summary}
        deadline={r.camp.registration_deadline}
        index={i}
      />
    ),
  },
  {
    key: "demographics",
    label: "Who came",
    render: (r, i) => (
      <DemographicsSection
        demographics={r.demographics}
        totalRegistered={r.summary.total_registered}
        index={i}
      />
    ),
  },
  {
    key: "categories",
    label: "Camper categories",
    render: (r, i) => <CategoriesSection categories={r.categories} index={i} />,
  },
  {
    key: "customFields",
    label: "Registration questions",
    render: (r, i) => (
      <CustomFieldsSection
        fields={r.custom_fields}
        totalRegistered={r.summary.total_registered}
        index={i}
      />
    ),
  },
  {
    key: "payments",
    label: "Payments",
    render: (r, i) => (
      <PaymentsSection
        payments={r.payments}
        totalRegistered={r.summary.total_registered}
        index={i}
      />
    ),
  },
  {
    key: "accommodation",
    label: "Rooms and beds",
    render: (r, i) => (
      <AccommodationSection accommodation={r.accommodation} index={i} />
    ),
  },
  {
    key: "pledges",
    label: "Pledges",
    render: (r, i) => <PledgesSection pledges={r.pledges} index={i} />,
  },
  {
    key: "financials",
    label: "Income and expenditure",
    render: (r, i) => <FinancialsSection financials={r.financials} index={i} />,
  },
  {
    key: "inventory",
    label: "Inventory and sales",
    render: (r, i) => <InventorySection inventory={r.inventory} index={i} />,
  },
  {
    key: "food",
    label: "Catering",
    render: (r, i) => <FoodSection food={r.food} index={i} />,
  },
  {
    key: "dataQuality",
    label: "Gaps in the record",
    render: (r, i) => (
      <DataQualitySection
        quality={r.data_quality}
        payments={r.payments}
        unallocatedCampers={r.accommodation.unallocated_campers}
        index={i}
      />
    ),
  },
  {
    key: "churches",
    label: "Church participation",
    render: (r, i) => <ChurchesSection churches={r.churches} index={i} />,
  },
];

const ALL_KEYS = SECTIONS.map((section) => section.key);

const CampReportPage = () => {
  const { campId } = useParams<{ campId: string }>();
  const [report, setReport] = useState<CampReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enabled, setEnabled] = useState<string[]>(ALL_KEYS);
  const [pickerOpen, setPickerOpen] = useState(false);

  const loadReport = useCallback(async () => {
    if (!campId) return;
    setLoading(true);
    setError(null);
    try {
      setReport(await reportApi.getCampReport(campId));
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  }, [campId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const visible = useMemo(
    () => SECTIONS.filter((section) => enabled.includes(section.key)),
    [enabled]
  );

  const toggle = (key: string) =>
    setEnabled((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key]
    );

  if (loading) {
    return <FullPageLoader message="Building the report" />;
  }

  if (error || !report) {
    return (
      <div className="report">
        <h1 className="report-cover__title">Report unavailable</h1>
        <p className="report-cover__dates">
          {error ?? "This camp could not be found."}
        </p>
        <div className="mt-6">
          <Button onClick={loadReport}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="report-toolbar no-print">
        <p className="report-toolbar__hint">
          {visible.length} of {SECTIONS.length} sections included. Choose "Save as
          PDF" as the destination in the print dialog.
        </p>
        <div className="report-toolbar__actions">
          <Button variant="outline" onClick={() => setPickerOpen((open) => !open)}>
            <SlidersHorizontal className="h-4 w-4 mr-2" />
            Choose sections
          </Button>
          <Button onClick={() => window.print()} disabled={visible.length === 0}>
            <Printer className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
        </div>
      </div>

      {pickerOpen && (
        <div className="report-picker no-print">
          <div className="report-picker__head">
            <span className="report-picker__title">Sections to include</span>
            <span className="report-picker__bulk">
              <button type="button" onClick={() => setEnabled(ALL_KEYS)}>
                Select all
              </button>
              <button type="button" onClick={() => setEnabled([])}>
                Clear all
              </button>
            </span>
          </div>
          <ul className="report-picker__list">
            {SECTIONS.map((section) => (
              <li key={section.key}>
                <label>
                  <input
                    type="checkbox"
                    checked={enabled.includes(section.key)}
                    onChange={() => toggle(section.key)}
                  />
                  {section.label}
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}

      <article className="report">
        <ReportCover camp={report.camp} summary={report.summary} />

        {visible.length === 0 ? (
          <p className="report-empty">
            No sections selected. Choose at least one to build the report.
          </p>
        ) : (
          visible.map((section, position) => (
            <div key={section.key}>{section.render(report, position + 1)}</div>
          ))
        )}
      </article>
    </div>
  );
};

export default CampReportPage;
