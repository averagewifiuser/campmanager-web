import { Camera, CameraOff } from "lucide-react"
import { useScanner } from "@/hooks/useScanner"
import { Button } from "./ui/button"
import { Notice } from "./ui/kit"

/** The camera, for reading camper cards. Typing the code always works too. */
export function Scanner({ onScan }: { onScan: (text: string) => void }) {
  const { video, state, start, stop } = useScanner(onScan)
  const isOn = state === "on" || state === "starting"
  return (
    <div className="flex flex-col gap-3">
      <video ref={video} playsInline muted aria-label="Camera" className={isOn ? "aspect-[4/3] w-full rounded-card bg-ink object-cover" : "hidden"} />
      {state === "refused" && <Notice tone="warn" icon={CameraOff}>The camera could not start. Allow it in your browser, or type the code instead.</Notice>}
      {isOn
        ? <Button kind="line" icon={CameraOff} onClick={stop}>Stop camera</Button>
        : <Button kind="line" icon={Camera} onClick={() => void start()}>Scan cards with the camera</Button>}
    </div>
  )
}
