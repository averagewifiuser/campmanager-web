/** Each tint with the only text colour that is readable on it. */
export const TONES = {
  ok: "bg-ok text-ok-ink",
  warn: "bg-warn text-warn-ink",
  bad: "bg-bad text-bad-ink",
  blue: "bg-blue text-blue-ink",
  purple: "bg-purple text-purple-ink",
  teal: "bg-teal text-teal-ink",
  orange: "bg-orange text-orange-ink",
  pink: "bg-pink text-pink-ink",
  grey: "bg-grey text-grey-ink",
}

export type Tone = keyof typeof TONES
