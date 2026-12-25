import localFont from "next/font/local";

// Clinic-form type: Public Sans for everything, Red Hat Mono for clock times. Self-hosted (SIL OFL, see fonts/).
export const sans = localFont({ variable: "--ff-sans", display: "swap", src: [
  { path: "./fonts/public-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
  { path: "./fonts/public-sans-latin-500-normal.woff2", weight: "500", style: "normal" },
  { path: "./fonts/public-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
  { path: "./fonts/public-sans-latin-700-normal.woff2", weight: "700", style: "normal" },
] });
export const mono = localFont({ variable: "--ff-mono", display: "swap", src: [
  { path: "./fonts/red-hat-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
  { path: "./fonts/red-hat-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  { path: "./fonts/red-hat-mono-latin-600-normal.woff2", weight: "600", style: "normal" },
] });
