/** Camper cards: a QR code with the camper's name and code, to print or email. */
import QRCode from "qrcode"
import { staffHttp } from "./api"
import { fullName } from "./format"
import type { CamperRow } from "./types"

type OnCard = Pick<CamperRow, "id" | "camper_code" | "surname" | "middle_name" | "last_name" | "category_name">

/** Cards already printed for past camps hold this same text, so scanners read both. */
export function cardText(camper: Pick<OnCard, "id" | "camper_code">): string {
  return JSON.stringify({ camperId: camper.id, camperCode: camper.camper_code, type: "camper_identification" })
}

export const qrPicture = (camper: Pick<OnCard, "id" | "camper_code">) => QRCode.toDataURL(cardText(camper), { width: 300, margin: 2 })

const PAGE = { width: 210, height: 297, margin: 10, across: 4, down: 4 }
const CELL = { width: (PAGE.width - PAGE.margin * 2) / PAGE.across, height: (PAGE.height - PAGE.margin * 2) / PAGE.down }
const QR_MM = 32

/** Where a card goes: which sheet, and how far from its top left corner in millimetres. */
export function cardPlace(index: number) {
  const perPage = PAGE.across * PAGE.down
  const onPage = index % perPage
  return {
    page: Math.floor(index / perPage),
    x: PAGE.margin + (onPage % PAGE.across) * CELL.width,
    y: PAGE.margin + Math.floor(onPage / PAGE.across) * CELL.height,
  }
}

/** Where the dark parts of a QR code go, as [x, y, width] in squares. Shapes print sharper than a picture and are far quicker to make. */
function qrStrips(text: string): { across: number; strips: [number, number, number][] } {
  const { size, data } = QRCode.create(text).modules
  const strips: [number, number, number][] = []
  for (let at = 0; at < data.length; at += 1) {
    const [x, y] = [at % size, Math.floor(at / size)]
    const last = strips[strips.length - 1]
    if (!data[at]) continue
    if (last && last[1] === y && last[0] + last[2] === x) last[2] += 1
    else strips.push([x, y, 1])
  }
  return { across: size, strips }
}

export async function saveCardsPdf(campName: string, campers: OnCard[]) {
  const { default: JsPdf } = await import("jspdf")
  const pdf = new JsPdf({ unit: "mm", format: "a4", compress: true })
  for (const [index, camper] of campers.entries()) {
    const { page, x, y } = cardPlace(index)
    if (page > 0 && index % (PAGE.across * PAGE.down) === 0) {
      pdf.addPage()
      // A thousand cards take a few seconds, so let the page breathe between sheets
      await new Promise((done) => setTimeout(done))
    }
    const middle = x + CELL.width / 2
    const write = (text: string, down: number, size: number, style = "normal") => {
      pdf.setFont("helvetica", style).setFontSize(size)
      pdf.text(pdf.splitTextToSize(text, CELL.width - 6).slice(0, 2), middle, y + down, { align: "center" })
    }
    pdf.setDrawColor(201, 210, 219).rect(x, y, CELL.width, CELL.height)
    write(campName, 6, 8, "bold")
    const { across, strips } = qrStrips(cardText(camper))
    const square = QR_MM / across
    for (const [left, down, wide] of strips) pdf.rect(middle - QR_MM / 2 + left * square, y + 12 + down * square, wide * square, square, "F")
    write(fullName(camper), 49, 9, "bold")
    write(`Code ${camper.camper_code}`, 58, 9)
    write(camper.category_name ?? "", 64, 7)
  }
  pdf.save(`${campName} cards.pdf`)
}

const CARD = { width: 300, height: 400, qr: 200 }

/** One card as a PNG. */
async function cardPicture(campName: string, camper: OnCard): Promise<string> {
  const canvas = document.createElement("canvas")
  canvas.width = CARD.width
  canvas.height = CARD.height
  const pen = canvas.getContext("2d")!
  const write = (text: string, down: number, font: string) => {
    pen.fillStyle = "#14202B"
    pen.font = `${font} Figtree, Arial, sans-serif`
    pen.fillText(text, CARD.width / 2, down, CARD.width - 30)
  }
  pen.fillStyle = "#FFFFFF"
  pen.fillRect(0, 0, CARD.width, CARD.height)
  pen.textAlign = "center"
  write(campName, 42, "800 22px")
  pen.drawImage(await loadPicture(await qrPicture(camper)), (CARD.width - CARD.qr) / 2, 64, CARD.qr, CARD.qr)
  write(fullName(camper), 306, "800 20px")
  write(`Code ${camper.camper_code}`, 338, "600 18px")
  write(camper.category_name ?? "", 366, "400 16px")
  return canvas.toDataURL("image/png")
}

function loadPicture(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const picture = new Image()
    picture.onload = () => resolve(picture)
    picture.onerror = () => reject(new Error("The QR code could not be drawn"))
    picture.src = source
  })
}

export async function emailCard(campName: string, camper: CamperRow) {
  const picture = await cardPicture(campName, camper)
  // This older route takes its fields without the usual "data" wrapper
  await staffHttp.post("/camps/send-email", {
    to: camper.email, subject: `Your camper card for ${campName}`, name: fullName(camper),
    camperCode: camper.camper_code, qrBase64: picture.split(",")[1],
  })
}
