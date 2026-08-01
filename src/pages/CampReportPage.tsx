// src/pages/CampReportPage.tsx
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Printer, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FullPageLoader } from "@/components/ui/full-page-loader";
import { handleApiError, reportApi } from "@/lib/api";
import type { CampReport } from "@/lib/report-types";

import { ReportCover } from "@/components/report/ReportCover";
import { SummarySection } from "@/components/report/SummarySection";
import { RegistrationSection } from "@/components/report/RegistrationSection";
import { DemographicsSection } from "@/components/report/DemographicsSection";
import { CategoriesSection } from "@/components/report/CategoriesSection";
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

const CampReportPage = () => {
  const { campId } = useParams<{ campId: string }>();
  const [report, setReport] = useState<CampReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          Choose "Save as PDF" as the destination in the print dialog.
        </p>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4 mr-2" />
          Download PDF
        </Button>
      </div>

      <article className="report">
        <ReportCover camp={report.camp} summary={report.summary} />

        <SummarySection summary={report.summary} index={1} />

        <RegistrationSection
          registration={report.registration}
          summary={report.summary}
          deadline={report.camp.registration_deadline}
          index={2}
        />

        <DemographicsSection
          demographics={report.demographics}
          totalRegistered={report.summary.total_registered}
          index={3}
        />

        <CategoriesSection categories={report.categories} index={4} />

        <ChurchesSection churches={report.churches} index={5} />

        <PaymentsSection
          payments={report.payments}
          totalRegistered={report.summary.total_registered}
          index={6}
        />

        <AccommodationSection accommodation={report.accommodation} index={7} />

        <PledgesSection pledges={report.pledges} index={8} />

        <FinancialsSection financials={report.financials} index={9} />

        <InventorySection inventory={report.inventory} index={10} />

        <FoodSection food={report.food} index={11} />

        <DataQualitySection
          quality={report.data_quality}
          payments={report.payments}
          unallocatedCampers={report.accommodation.unallocated_campers}
          index={12}
        />
      </article>
    </div>
  );
};

export default CampReportPage;
