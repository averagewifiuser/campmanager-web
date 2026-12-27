import jsQR from "jsqr"
import QRCode from "qrcode"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { camper } from "@/test/data"
import { server } from "@/test/server"
import { cardText, emailCard, qrPicture, saveCardsPdf } from "./cards"

const pdf = vi.hoisted(() => ({ addPage: vi.fn(), addImage: vi.fn(), save: vi.fn(), text: vi.fn(), rect: vi.fn() }))
vi.mock("jspdf", () => ({
  default: class {
    addPage = pdf.addPage
    addImage = pdf.addImage
    save = pdf.save
    text = pdf.text
    rect = pdf.rect
    setFont = () => this
    setFontSize = () => this
    setDrawColor = () => this
    splitTextToSize = (text: string) => [text]
  },
}))

it("makes a QR code a phone camera can read back", () => {
  const { modules } = QRCode.create(cardText({ id: "p1", camper_code: "ABC123" }), {})
  const scale = 4
  const side = (modules.size + 8) * scale
  const pixels = new Uint8ClampedArray(side * side * 4).fill(255)
  for (let at = 0; at < side * side; at++) {
    const [row, column] = [Math.floor(at / side / scale) - 4, Math.floor((at % side) / scale) - 4]
    if (row >= 0 && column >= 0 && row < modules.size && column < modules.size && modules.get(row, column)) pixels.fill(0, at * 4, at * 4 + 3)
  }
  expect(JSON.parse(jsQR(pixels, side, side)!.data)).toMatchObject({ camperId: "p1", camperCode: "ABC123" })
})

describe("printing", () => {
  it("starts a new sheet after sixteen cards", async () => {
    await saveCardsPdf("Easter", Array.from({ length: 17 }, (_, at) => camper({ id: `p${at}`, camper_code: `C${at}` })))
    expect([pdf.rect.mock.calls.length, pdf.addPage.mock.calls.length]).toEqual([17, 1])
    expect(pdf.text.mock.calls.some(([lines]) => lines[0] === "Code C16")).toBe(true)
    expect(pdf.save).toHaveBeenCalledWith("Easter cards.pdf")
  })
  it("squeezes the pictures, which are 270 KB each otherwise", async () => {
    const { default: JsPdf } = await vi.importActual<typeof import("jspdf")>("jspdf")
    await saveCardsPdf("Easter", [camper()])
    const real = new JsPdf()
    type Picture = [data: string, kind: string, x: number, y: number, width: number, height: number, alias?: string, squeeze?: "FAST"]
    real.addImage(...(pdf.addImage.mock.lastCall as Picture))
    expect(real.output("arraybuffer").byteLength).toBeLessThan(50_000)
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
