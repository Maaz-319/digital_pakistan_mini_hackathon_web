import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AuthProvider } from "@/components/Auth";
import "./globals.css";
import "./site.css";
import "./dark.css";

const display = localFont({ variable: "--font-display", display: "swap", src: [
  { path: "../public/fonts/bricolage-grotesque-latin-600-normal.woff2", weight: "600" },
  { path: "../public/fonts/bricolage-grotesque-latin-700-normal.woff2", weight: "700" },
  { path: "../public/fonts/bricolage-grotesque-latin-800-normal.woff2", weight: "800" }] });
const body = localFont({ variable: "--font-body", display: "swap", src: [
  { path: "../public/fonts/instrument-sans-latin-400-normal.woff2", weight: "400" },
  { path: "../public/fonts/instrument-sans-latin-500-normal.woff2", weight: "500" },
  { path: "../public/fonts/instrument-sans-latin-600-normal.woff2", weight: "600" }] });

export const metadata: Metadata = {
  title: "Fixly: not fixed until you say so",
  description: "Report a broken drain, road or light in Lahore. It stays open until you confirm the repair. Independent, not a government service.",
  openGraph: { title: "Fixly: not fixed until you say so", description: "A civic complaint loop that only closes when the reporter confirms the fix." },
};
export const viewport: Viewport = { themeColor: "#061C16", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={`${display.variable} ${body.variable}`}>
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
