import { toast } from "./toast"

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast({ text: "Copied" })
  } catch {
    // Some browsers refuse to copy; showing the address lets people copy it by hand
    toast({ text, isError: true })
  }
}

export type Cell = string | number | null | undefined

/** Save rows as an Excel file. The library is large, so it is fetched only when needed. */
export async function saveSheet(name: string, rows: Record<string, Cell>[]) {
  const { utils, writeFile } = await import("xlsx")
  const book = utils.book_new()
  utils.book_append_sheet(book, utils.json_to_sheet(rows), "Sheet1")
  writeFile(book, `${name}.xlsx`)
}

/** Rows of an uploaded Excel or CSV file, with tidy lower-case headings. */
export async function readSheet(file: File): Promise<Record<string, string>[]> {
  const { read, utils } = await import("xlsx")
  const isText = file.name.toLowerCase().endsWith(".csv")
  // CSV is read as text so that Excel's guesses cannot turn "007" into 7
  const book = isText ? read(await file.text(), { type: "string", raw: true }) : read(await file.arrayBuffer())
  const rows = utils.sheet_to_json<Record<string, unknown>>(book.Sheets[book.SheetNames[0]], { defval: "", raw: false })
  return rows.map((row) => Object.fromEntries(
    Object.entries(row).map(([head, value]) => [head.trim().toLowerCase().replace(/[\s_]+/g, " "), String(value).trim()]),
  ))
}

export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("That file could not be read"))
    reader.readAsDataURL(file)
  })
}
