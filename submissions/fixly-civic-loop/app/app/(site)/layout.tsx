import { SiteFooter } from "@/components/SiteChrome";
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <><a className="skip" href="#main">Skip to content</a>{children}<SiteFooter /></>;
}
