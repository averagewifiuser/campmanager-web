export interface ChurchInput {
  name: string
  district: string
  area: string
  region: string
}

/** Churches from a spreadsheet. "Church" and "Church name" work as the heading too. */
export function churchesFromSheet(rows: Record<string, string>[]): ChurchInput[] {
  const churches = rows.map((row) => ({
    name: row.name || row.church || row["church name"] || "",
    district: row.district ?? "", area: row.area ?? "", region: row.region ?? "",
  })).filter((church) => church.name)
  if (churches.length === 0) throw new Error("No churches found. Check that the first row has a Name heading.")
  return churches
}
