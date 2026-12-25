import { Public_Sans, Red_Hat_Mono } from "next/font/google";

// Clinic-form type: Public Sans for everything, Red Hat Mono for clock times and counts. Bundled at build time.
export const sans = Public_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--ff-sans", display: "swap" });
export const mono = Red_Hat_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--ff-mono", display: "swap" });
