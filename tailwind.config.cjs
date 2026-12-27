/** Design tokens. Each tone is a tint with the only text colour that may sit on it. */
const tone = (tint, ink) => ({ DEFAULT: tint, ink })

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Figtree", "system-ui", "sans-serif"] },
      colors: {
        ink: "#14202B",
        sub: "#4A5A6A",
        page: "#F4F6F8",
        line: "#C9D2DB",
        hair: "#E1E6EB",
        control: "#9AA8B6",
        danger: "#7A130C",
        // The colour of the section on screen, set by the page shell
        section: "var(--section)",
        ok: tone("#CDEFD9", "#0C4A27"),
        warn: tone("#FFE3A3", "#4A2E00"),
        bad: tone("#F9D8D5", "#7A130C"),
        blue: tone("#DCE8F8", "#14365F"),
        purple: tone("#EADCF7", "#4A2374"),
        teal: tone("#D5EEEE", "#0A4F4F"),
        orange: tone("#FFE7C2", "#6B3A00"),
        pink: tone("#F8DDEA", "#6E1D43"),
        grey: tone("#E7ECF1", "#33414E"),
      },
      borderRadius: { control: "10px", card: "14px" },
      minHeight: { touch: "44px", big: "56px" },
      spacing: { touch: "44px" },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
