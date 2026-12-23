import { Outlet } from "react-router-dom";
import PrimaryNavigation from "../components/layout/PrimaryNavigation.jsx";
import SiteFooter from "../components/layout/SiteFooter.jsx";

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <PrimaryNavigation />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
