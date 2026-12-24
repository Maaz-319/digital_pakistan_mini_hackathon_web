import { SiteNav } from "@/components/SiteChrome";
import { CityLive } from "@/components/CityLive";
import { stats } from "@/lib/server/service";
export const metadata = { title: "City data" };
export const dynamic = "force-dynamic";
export default function Page() { return (<><SiteNav dark /><CityLive initial={stats()} /></>); }
