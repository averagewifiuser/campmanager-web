// src/lib/report-types.ts
// Mirrors the payload from GET /camps/:campId/report

export interface ReportCamp {
  id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  location: string | null;
  capacity: number;
  base_fee: number;
  description: string | null;
  registration_deadline: string | null;
  is_active: boolean;
  generated_at: string;
}

export interface ReportSummary {
  total_registered: number;
  total_checked_in: number;
  check_in_rate: number;
  no_show_count: number;
  no_show_rate: number;
  capacity: number;
  capacity_utilization: number;
  expected_revenue: number;
  collected_revenue: number;
  collection_rate: number;
  outstanding_balance: number;
  beds_available: number;
  beds_allocated: number;
}

export interface RegistrationByDate {
  date: string;
  count: number;
  cumulative: number;
}

export interface ReportRegistration {
  by_date: RegistrationByDate[];
  registrations_after_deadline: number;
  by_link: { link_name: string; count: number }[];
  first_registration: string | null;
  last_registration: string | null;
}

export interface ReportDemographics {
  by_age_band: { band: string; count: number }[];
  by_sex: { sex: string; count: number }[];
  age_min: number;
  age_max: number;
  age_average: number;
  age_median: number;
}

export interface ReportCategory {
  name: string;
  count: number;
  share: number;
  discount_percentage: number;
  discount_amount: number;
  expected_revenue: number;
  collected_revenue: number;
  total_discount_given: number;
  checked_in: number;
}

export interface CustomFieldOption {
  option: string;
  count: number;
  share: number;
}

export interface ReportCustomField {
  field_name: string;
  field_type: string;
  is_required: boolean;
  is_multi_select: boolean;
  answered_count: number;
  unanswered_count: number;
  answered_rate: number;
  options: CustomFieldOption[];
  options_truncated: number;
}

export interface ReportChurches {
  total_churches_represented: number;
  total_churches_registered: number;
  by_church: {
    name: string;
    district: string | null;
    area: string | null;
    region: string | null;
    count: number;
    checked_in: number;
    collected: number;
  }[];
  by_district: { district: string; count: number }[];
  by_area: { area: string; count: number }[];
  by_region: { region: string; count: number }[];
}

export interface ReportPayments {
  expected_total: number;
  collected_total: number;
  outstanding_total: number;
  collection_rate: number;
  payment_count: number;
  fully_paid_count: number;
  partially_paid_count: number;
  unpaid_count: number;
  by_channel: { channel: string; count: number; amount: number }[];
  has_paid_flag_true: number;
  flag_mismatch_count: number;
}

export interface ReportAccommodation {
  total_rooms: number;
  usable_rooms: number;
  damaged_rooms: number;
  special_rooms: number;
  total_beds: number;
  base_beds: number;
  extra_beds: number;
  allocated_beds: number;
  free_beds: number;
  occupancy_rate: number;
  unallocated_campers: number;
  by_hostel: {
    hostel_name: string;
    rooms: number;
    beds: number;
    allocated: number;
    occupancy_rate: number;
  }[];
  by_gender: {
    room_gender: string;
    rooms: number;
    beds: number;
    allocated: number;
    occupancy_rate: number;
  }[];
}

export interface ReportPledges {
  pledge_count: number;
  total_pledged: number;
  total_fulfilled: number;
  total_outstanding: number;
  fulfillment_rate: number;
  fully_fulfilled_count: number;
  by_status: { status: string; count: number; amount: number }[];
}

export interface ReportFinancials {
  transaction_count: number;
  total_income: number;
  total_expense: number;
  net: number;
  by_category: {
    transaction_type: string;
    transaction_category: string;
    count: number;
    amount: number;
  }[];
}

export interface ReportInventory {
  item_count: number;
  total_stock_value: number;
  items: {
    name: string;
    inventory_type: string;
    cost: number;
    quantity: number;
    stock_value: number;
  }[];
  sales: {
    purchase_count: number;
    total_sales: number;
    unsupplied_count: number;
  };
}

export interface ReportFood {
  total_meals_recorded: number;
  total_quantity: number;
  by_category: { category: string; entries: number; quantity: number }[];
  by_vendor: { vendor: string; entries: number; quantity: number }[];
  allocations_recorded: number;
  campers_served: number;
  coverage_rate: number;
}

export interface ReportDataQuality {
  shared_payments_detected: number;
  payments_not_linked_to_any_registration: number;
  registrations_missing_email: number;
  registrations_missing_church: number;
  checked_in_without_bed: number;
}

export interface CampReport {
  camp: ReportCamp;
  summary: ReportSummary;
  registration: ReportRegistration;
  demographics: ReportDemographics;
  categories: ReportCategory[];
  custom_fields: ReportCustomField[];
  churches: ReportChurches;
  payments: ReportPayments;
  accommodation: ReportAccommodation;
  pledges: ReportPledges;
  financials: ReportFinancials;
  inventory: ReportInventory;
  food: ReportFood;
  data_quality: ReportDataQuality;
}
