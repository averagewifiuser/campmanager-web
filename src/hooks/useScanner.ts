import { useCallback, useEffect, useRef, useState } from "react"

const LOOK_EVERY_MS = 150
/** The same card held in front of the camera counts once. */
const SAME_CARD_MS = 3000

type State = "off" | "starting" | "on" | "refused"

/** Reads QR codes from the camera until it is stopped. */
export function useScanner(onScan: (text: string) => void) {
  const video = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<State>("off")
  const stream = useRef<MediaStream | null>(null)
  const report = useRef(onScan)
  useEffect(() => {
    report.current = onScan
  })

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((track) => track.stop())
    stream.current = null
    setState("off")
  }, [])
  useEffect(() => stop, [stop])

  const start = useCallback(async () => {
    setState("starting")
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
      video.current!.srcObject = stream.current
      await video.current!.play()
      setState("on")
    } catch {
      stream.current?.getTracks().forEach((track) => track.stop())
      setState("refused")
    }
  }, [])

  useEffect(() => (state === "on" ? watch(video.current!, (text) => report.current(text)) : undefined), [state])

  return { video, state, start, stop }
}

function watch(video: HTMLVideoElement, onText: (text: string) => void) {
  const canvas = document.createElement("canvas")
  const pen = canvas.getContext("2d", { willReadFrequently: true })!
  let isRunning = true
  let last = { text: "", at: 0 }

  async function look(read: typeof import("jsqr").default) {
    while (isRunning) {
      if (video.readyState >= video.HAVE_CURRENT_DATA) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        pen.drawImage(video, 0, 0)
        const { data, width, height } = pen.getImageData(0, 0, canvas.width, canvas.height)
        const text = read(data, width, height)?.data
        if (text && (text !== last.text || Date.now() - last.at > SAME_CARD_MS)) onText(text)
        if (text) last = { text, at: Date.now() }
      }
      await new Promise((done) => setTimeout(done, LOOK_EVERY_MS))
    }
  }

  void import("jsqr").then((library) => look(library.default))
  return () => {
    isRunning = false
  }
}
