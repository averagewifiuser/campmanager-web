// src/components/report/AccommodationSection.tsx
import React from "react";
import type { ReportAccommodation } from "@/lib/report-types";
import { OccupancyChart } from "./charts/OccupancyChart";
import {
  Empty,
  Note,
  Section,
  Stat,
  StatRow,
  Table,
  number,
  percent,
  titleCase,
} from "./ReportShell";

interface Props {
  accommodation: ReportAccommodation;
  index: number;
}

export const AccommodationSection: React.FC<Props> = ({ accommodation, index }) => (
  <Section
    index={index}
    title="Rooms and beds"
    description="How the accommodation was set up and how much of it was used."
  >
    {accommodation.total_rooms === 0 ? (
      <Empty what="rooms" />
    ) : (
      <>
        <StatRow>
          <Stat
            label="Rooms"
            value={number(accommodation.total_rooms)}
            detail={`${number(accommodation.usable_rooms)} usable, ${number(accommodation.damaged_rooms)} out of service`}
          />
          <Stat
            label="Beds available"
            value={number(accommodation.total_beds)}
            detail={`${number(accommodation.base_beds)} standard + ${number(accommodation.extra_beds)} extra`}
          />
          <Stat
            label="Beds allocated"
            value={number(accommodation.allocated_beds)}
            detail={`${percent(accommodation.occupancy_rate)} occupancy`}
          />
          <Stat
            label="Beds unused"
            value={number(accommodation.free_beds)}
            detail="Spare capacity"
          />
        </StatRow>

        {accommodation.by_hostel.length > 0 && (
          <OccupancyChart
            data={accommodation.by_hostel.map((row) => ({
              label: row.hostel_name,
              beds: row.beds,
              allocated: row.allocated,
            }))}
          />
        )}

        <Table columns={["Hostel", "Rooms", "Beds", "Used", "Occupancy"]}>
          {accommodation.by_hostel.map((row) => (
            <tr key={row.hostel_name}>
              <td>{row.hostel_name}</td>
              <td className="is-numeric">{number(row.rooms)}</td>
              <td className="is-numeric">{number(row.beds)}</td>
              <td className="is-numeric">{number(row.allocated)}</td>
              <td className="is-numeric">{percent(row.occupancy_rate)}</td>
            </tr>
          ))}
        </Table>

        {accommodation.by_gender.length > 0 && (
          <Table
            columns={["Room type", "Rooms", "Beds", "Used", "Occupancy"]}
            caption="By room designation"
          >
            {accommodation.by_gender.map((row) => (
              <tr key={row.room_gender}>
                <td>{titleCase(row.room_gender)}</td>
                <td className="is-numeric">{number(row.rooms)}</td>
                <td className="is-numeric">{number(row.beds)}</td>
                <td className="is-numeric">{number(row.allocated)}</td>
                <td className="is-numeric">{percent(row.occupancy_rate)}</td>
              </tr>
            ))}
          </Table>
        )}

        {accommodation.unallocated_campers > 0 && (
          <Note>
            {number(accommodation.unallocated_campers)} registered camper
            {accommodation.unallocated_campers === 1 ? " was" : "s were"} never given a
            bed in the system.
          </Note>
        )}
      </>
    )}
  </Section>
);
