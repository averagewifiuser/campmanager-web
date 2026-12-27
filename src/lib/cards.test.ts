import jsQR from "jsqr"
import QRCode from "qrcode"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { camper } from "@/test/data"
import { server } from "@/test/server"
import { emailCard, qrPicture, saveCardsPdf } from "./cards"

const pdf = vi.hoisted(() => ({ addPage: vi.fn(), save: vi.fn(), text: vi.fn(), rect: vi.fn() }))
vi.mock("jspdf", () => ({
  default: class {
    addPage = pdf.addPage
    save = pdf.save
    text = pdf.text
    rect = pdf.rect
    setFont = () => this
    setFontSize = () => this
    setDrawColor = () => this
    splitTextToSize = (text: string) => [text]
  },
}))

type Box = [x: number, y: number, width: number, height: number, fill?: "F"]
const drawn = () => pdf.rect.mock.calls as Box[]

/** The first sheet as a camera would see it. */
function photograph(dotsPerMm = 8) {
  const [width, height] = [60 * dotsPerMm, 80 * dotsPerMm]
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255)
  for (const [x, y, wide, tall] of drawn().filter((box) => box[4] === "F")) {
    for (let row = Math.round(y * dotsPerMm); row < Math.round((y + tall) * dotsPerMm); row++) {
      for (let at = Math.round(x * dotsPerMm); at < Math.round((x + wide) * dotsPerMm); at++) pixels.fill(0, (row * width + at) * 4, (row * width + at) * 4 + 3)
    }
  }
  return jsQR(pixels, width, height)
}

describe("printing", () => {
  beforeEach(() => vi.clearAllMocks())
  it("prints a QR code a phone camera can read back", async () => {
    await saveCardsPdf("Easter", [camper()])
    expect(JSON.parse(photograph()!.data)).toEqual({ camperId: "p1", camperCode: "ABC123", type: "camper_identification" })
  })
  it("starts a new sheet after sixteen cards", async () => {
    await saveCardsPdf("Easter", Array.from({ length: 17 }, (_, at) => camper({ id: `p${at}`, camper_code: `C${at}` })))
    expect([drawn().filter((box) => box[4] !== "F").length, pdf.addPage.mock.calls.length]).toEqual([17, 1])
    expect(pdf.text.mock.calls.some(([lines]) => lines[0] === "Code C16")).toBe(true)
    expect(pdf.save).toHaveBeenCalledWith("Easter cards.pdf")
  })
})

describe("emailing", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ fillRect: vi.fn(), fillText: vi.fn(), drawImage: vi.fn() } as never)
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,CARD")
  })
  const pictures = (event: "onload" | "onerror") => vi.stubGlobal("Image", class {
    onload = () => {}
    onerror = () => {}
    set src(_: string) { queueMicrotask(() => this[event]()) }
  })
  it("sends the picture to the camper's own address", async () => {
    pictures("onload")
    server.on("POST /camps/send-email", null)
    vi.spyOn(QRCode, "toDataURL").mockResolvedValue("data:image/png;base64,QR" as never)
    await emailCard("Easter", camper({ email: "ama@example.com" }))
    expect(server.sent("POST /camps/send-email")).toEqual([{ to: "ama@example.com", subject: "Your camper card for Easter", name: "Ama Mensah", camperCode: "ABC123", qrBase64: "CARD" }])
    vi.unstubAllGlobals()
  })
  it("sends nothing when the picture cannot be drawn", async () => {
    pictures("onerror")
    vi.spyOn(QRCode, "toDataURL").mockResolvedValue("data:broken" as never)
    await expect(emailCard("Easter", camper())).rejects.toThrow("could not be drawn")
    expect(server.asked).toEqual([])
    vi.unstubAllGlobals()
  })
})

it("draws the QR code as a picture", async () => {
  expect(await qrPicture({ id: "p1", camper_code: "ABC123" })).toMatch(/^data:image\/png/)
})
