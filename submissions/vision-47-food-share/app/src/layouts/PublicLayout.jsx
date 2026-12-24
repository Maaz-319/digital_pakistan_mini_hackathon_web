import { Outlet } from "react-router-dom";
import PrimaryNavigation from "../components/layout/PrimaryNavigation.jsx";
import SiteFooter from "../components/layout/SiteFooter.jsx";
import { ScrollProgress } from "../components/common/MotionPrimitives.jsx";

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory text-ink">
      <ScrollProgress />
      <PrimaryNavigation />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
