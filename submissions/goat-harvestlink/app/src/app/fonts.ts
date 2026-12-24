import { IBM_Plex_Sans, Noto_Nastaliq_Urdu } from "next/font/google";

export const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex",
});

/** About 240 KB, so only the Urdu layout uses it. */
export const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-nastaliq",
  preload: false,
});
