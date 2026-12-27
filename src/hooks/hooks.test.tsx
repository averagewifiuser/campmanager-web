import { act, renderHook, screen, waitFor } from "@testing-library/react"
import { type ReactNode, useState } from "react"
import { MemoryRouter } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { show } from "@/test/app"
import { api } from "@/lib/api"
import { Refusal, pageOf, server } from "@/test/server"
import { useGet, usePage, usePublicGet, useSave } from "./useData"
import { useDelayed } from "./useDelayed"
import { useFilters } from "./useFilters"
import { usePageTitle } from "./usePageTitle"
import { useScanner } from "./useScanner"
import { useSlices } from "./useSlices"

const jsQR = vi.hoisted(() => vi.fn())
vi.mock("jsqr", () => ({ default: jsQR }))

describe("useSave", () => {
  function Counter({ showsOwnError }: { showsOwnError?: boolean }) {
    const total = useGet<number>("/total")
    const save = useSave((add: number) => api.post("/total", { add }), { done: (_, add) => `Added ${add}`, showsOwnError })
    return <button onClick={() => save.mutate(2)}>Total {total.data}</button>
  }
  it("reads the page again after saving, and says so", async () => {
    let total = 1
    server.on("GET /total", () => total)
    server.on("POST /total", () => { total = 3 })
    const { user } = show(<Counter />)
    await user.click(await screen.findByText("Total 1"))
    expect(await screen.findByText("Total 3")).toBeVisible()
    expect(screen.getByText("Added 2")).toBeVisible()
  })
  it("shows why it failed, unless the form shows that itself", async () => {
    server.on("GET /total", 1)
    server.on("POST /total", new Refusal(409, "Not now"))
    const first = show(<Counter />)
    await first.user.click(await screen.findByText("Total 1"))
    expect(await screen.findByText("Not now")).toBeVisible()
    await first.user.click(screen.getByLabelText("Close message"))
    first.unmount()
    const second = show(<Counter showsOwnError />)
    await second.user.click(await screen.findByText("Total 1"))
    await waitFor(() => expect(server.count("POST /total")).toBe(2))
    expect(screen.queryByText("Not now")).toBeNull()
  })
})

it("keeps the last page on screen while the next one loads", async () => {
  let arrive: (rows: unknown) => void = () => {}
  server.on("GET /rows", ({ params }: { params: Record<string, unknown> }) => (params.page === 1 ? pageOf(["one"]) : new Promise((done) => { arrive = done })))
  function Pages() {
    const [page, setPage] = useState(1)
    return <button onClick={() => setPage(2)}>{usePage<string>("/rows", { page }).data?.data.join() ?? "nothing"}</button>
  }
  const { user } = show(<Pages />)
  await user.click(await screen.findByText("one"))
  await waitFor(() => expect(server.count("GET /rows")).toBe(2))
  expect(screen.getByText("one")).toBeVisible()
  arrive(pageOf(["two"]))
  expect(await screen.findByText("two")).toBeVisible()
})

it("does not ask until it is allowed to", () => {
  function Quiet() {
    return <p>{String(usePublicGet("/never", { enabled: false }).data)}</p>
  }
  show(<Quiet />)
  expect(server.asked).toEqual([])
})

describe("useFilters", () => {
  const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={["/?q=ama&page=3"]}>{children}</MemoryRouter>
  const read = () => renderHook(() => useFilters(), { wrapper }).result
  it("goes back to the first page when a filter changes", () => {
    const result = read()
    act(() => result.current[1]({ sex: "male" }))
    expect(result.current[0]).toEqual({ q: "ama", sex: "male" })
  })
  it("keeps the filters when only the page changes, and drops empty ones", () => {
    const result = read()
    act(() => result.current[1]({ page: "4" }))
    expect(result.current[0]).toEqual({ q: "ama", page: "4" })
    act(() => result.current[1]({ q: "" }))
    expect(result.current[0]).toEqual({})
  })
})

it("waits for typing to pause", () => {
  vi.useFakeTimers()
  const { result, rerender } = renderHook(({ text }) => useDelayed(text), { initialProps: { text: "a" } })
  rerender({ text: "am" })
  act(() => void vi.advanceTimersByTime(200))
  rerender({ text: "ama" })
  act(() => void vi.advanceTimersByTime(200))
  expect(result.current).toBe("a")
  act(() => void vi.advanceTimersByTime(100))
  expect(result.current).toBe("ama")
})

it("falls back to the last page when the list gets shorter", () => {
  const { result, rerender } = renderHook(({ rows }) => useSlices(rows, 2), { initialProps: { rows: [1, 2, 3, 4, 5] } })
  act(() => result.current.pager.onPage(3))
  expect(result.current.rows).toEqual([5])
  act(() => result.current.pager.onPerPage(3))
  expect([result.current.pager.page, result.current.rows]).toEqual([1, [1, 2, 3]])
  act(() => result.current.pager.onPerPage(2))
  act(() => result.current.pager.onPage(3))
  rerender({ rows: [1, 2, 3] })
  expect([result.current.rows, result.current.pager.page]).toEqual([[3], 2])
})

it("names the browser tab", () => {
  renderHook(() => usePageTitle("Rooms"))
  expect(document.title).toBe("Rooms · CampManager")
})

describe("useScanner", () => {
  const track = { stop: vi.fn() }
  const camera = vi.fn()
  function Scan({ onScan }: { onScan: (text: string) => void }) {
    const { video, state, start, stop } = useScanner(onScan)
    return <><video ref={video} /><button onClick={() => void start()}>start</button><button onClick={stop}>stop</button><p>{state}</p></>
  }
  beforeEach(() => {
    track.stop.mockClear()
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: camera } })
    camera.mockResolvedValue({ getTracks: () => [track] })
    Object.defineProperty(HTMLMediaElement.prototype, "srcObject", { configurable: true, writable: true, value: null })
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue()
    vi.spyOn(HTMLMediaElement.prototype, "readyState", "get").mockReturnValue(4)
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: vi.fn(), getImageData: () => ({ data: [], width: 1, height: 1 }) } as never)
  })
  it("counts a card held in front of the camera once, then lets go of the camera", async () => {
    jsQR.mockReturnValue({ data: "ABC123" })
    const onScan = vi.fn()
    const { user } = show(<Scan onScan={onScan} />)
    await user.click(screen.getByText("start"))
    expect(await screen.findByText("on")).toBeVisible()
    await waitFor(() => expect(jsQR.mock.calls.length).toBeGreaterThan(2))
    expect(onScan.mock.calls).toEqual([["ABC123"]])
    await user.click(screen.getByText("stop"))
    expect(track.stop).toHaveBeenCalled()
    expect(screen.getByText("off")).toBeVisible()
  })
  it("says when the camera is not allowed", async () => {
    camera.mockRejectedValue(new Error("denied"))
    const { user } = show(<Scan onScan={vi.fn()} />)
    await user.click(screen.getByText("start"))
    expect(await screen.findByText("refused")).toBeVisible()
  })
})
