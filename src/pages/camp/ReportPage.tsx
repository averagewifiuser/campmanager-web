import { Printer, SlidersHorizontal } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Page } from "@/components/layout/Page";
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
import { Button } from "@/components/ui/button";
import { Tick } from "@/components/ui/fields";
import { Card, Empty, Load } from "@/components/ui/kit";
import { useGet } from "@/hooks/useData";
import { useCamp } from "@/lib/camp";
import type { CampReport } from "@/lib/report-types";
import "@/styles/report-print.css";

/**
 * The report's sections, in printed order. Each renders itself given the report
 * and its position, so numbering follows what is actually shown - hide a section
 * and the rest renumber rather than leaving a gap.
 */
const SECTIONS: {
  key: string;
  label: string;
  render: (report: CampReport, index: number) => ReactNode;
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
    key: "churches",
    label: "Church participation",
    render: (r, i) => <ChurchesSection churches={r.churches} index={i} />,
  },
  // Last, because it hides itself when nothing is missing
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
];

const ALL_KEYS = SECTIONS.map((section) => section.key);

export function ReportPage() {
  const camp = useCamp();
  const report = useGet<CampReport>(`${camp.api}/report`);
  const [chosen, setChosen] = useState(ALL_KEYS);
  const [isChoosing, setChoosing] = useState(false);
  const shown = SECTIONS.filter((section) => chosen.includes(section.key));
  return (
    <Page
      title="Camp report"
      actions={<>
        <Button kind="line" icon={SlidersHorizontal} aria-expanded={isChoosing} onClick={() => setChoosing(!isChoosing)}>Choose sections</Button>
        <Button icon={Printer} disabled={!report.data || shown.length === 0} onClick={() => window.print()}>Print or save PDF</Button>
      </>}
    >
      {isChoosing && <SectionPicker chosen={chosen} setChosen={setChosen} />}
      <Load from={report}>
        {(data) => (
          <article className="report">
            <ReportCover camp={data.camp} summary={data.summary} />
            {shown.map((section, at) => <div key={section.key} className="min-w-0">{section.render(data, at + 1)}</div>)}
            {shown.length === 0 && <Empty title="No sections chosen">Choose at least one section to print the report.</Empty>}
          </article>
        )}
      </Load>
    </Page>
  );
}

function SectionPicker({ chosen, setChosen }: { chosen: string[]; setChosen: (keys: string[]) => void }) {
  const toggle = (key: string) => setChosen(chosen.includes(key) ? chosen.filter((one) => one !== key) : [...chosen, key]);
  return (
    <Card
      title="Sections to include" className="print:hidden"
      action={<div className="flex gap-3"><Button kind="line" onClick={() => setChosen(ALL_KEYS)}>All</Button><Button kind="line" onClick={() => setChosen([])}>None</Button></div>}
    >
      <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((section) => <Tick key={section.key} label={section.label} checked={chosen.includes(section.key)} onChange={() => toggle(section.key)} />)}
      </div>
    </Card>
  );
}
