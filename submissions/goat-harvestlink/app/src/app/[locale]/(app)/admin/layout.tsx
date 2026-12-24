import { Suspense, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePageRole } from "@/lib/auth/session";

async function AdminOnly({ children }: { children: ReactNode }) {
  await requirePageRole("admin");
  return children;
}

/** Every page checks the role again, because a layout is not re-run on navigation. */
export default function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  return (
    <Suspense fallback={<Skeleton className="h-40" />}>
      <AdminOnly>{children}</AdminOnly>
    </Suspense>
  );
}
