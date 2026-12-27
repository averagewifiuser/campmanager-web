import { Upload } from "lucide-react"

/** A button that opens the device's file picker. */
export function FilePick({ label, accept, onFile }: { label: string; accept: string; onFile: (file: File) => void }) {
  return (
    <label className="inline-flex min-h-touch cursor-pointer items-center gap-2 self-start rounded-control border-2 border-section bg-white px-[18px] text-[15px] font-extrabold text-section focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-section">
      <Upload size={18} aria-hidden />{label}
      <input
        type="file" accept={accept} className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Cleared so that choosing the same file again after fixing it still counts
          event.target.value = ""
          if (file) onFile(file)
        }}
      />
    </label>
  )
}
